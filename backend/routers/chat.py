"""Topic-based community chat for signed-in Spiritual Vibz members."""
import re
import sqlite3
import time
import unicodedata
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from .accounts import user
from ..services import memberships as m

router = APIRouter(prefix='/api/account/chat', tags=['Community chat'])

ROOMS = [
    {'id':'astrology-zodiac','title':'Astrology & Zodiac','description':'Signs, chart placements and zodiac learning.','icon':'♈'},
    {'id':'cosmos-transits','title':'Cosmos & Planetary Transits','description':'Planetary movements, aspects and sky watching.','icon':'🪐'},
    {'id':'moon-phases','title':'Moon Phases & Lunar Energy','description':'Lunar calendar, phases and moon observations.','icon':'🌙'},
    {'id':'tarot','title':'Tarot Readings & Card Meanings','description':'Tarot study, spreads and card symbolism.','icon':'🃏'},
    {'id':'numerology','title':'Numerology','description':'Life paths, numbers and symbolic patterns.','icon':'🔢'},
    {'id':'birth-charts','title':'Birth Charts & Houses','description':'Natal charts, planets and the twelve houses.','icon':'✨'},
    {'id':'draconic-astrology','title':'Draconic Astrology','description':'Draconic charts and their interpretations.','icon':'🐉'},
    {'id':'chinese-zodiac','title':'Chinese Zodiac','description':'The animal cycle, elements and BaZi learning.','icon':'🐲'},
    {'id':'rituals','title':'Rituals & Spiritual Practices','description':'Personal practices, reflection and traditions.','icon':'🕯️'},
    {'id':'dreams-intuition','title':'Dreams, Symbols & Intuition','description':'Dream journals, symbols and intuitive reflection.','icon':'💫'},
    {'id':'crystals-energy','title':'Crystals & Energy','description':'Crystal lore, meanings and mindful practices.','icon':'💎'},
    {'id':'general','title':'General Spiritual Vibz','description':'Introductions and conversations across the app.','icon':'💜'},
]
ROOM_IDS = {room['id'] for room in ROOMS}

# Topic filters are intentionally phrase/context based: ordinary astrology,
# tarot and spiritual vocabulary must remain usable in these rooms.
BLOCKED_PHRASES = (
    'vote for', 'campaign for', 'political party', 'election fraud',
    'religious debate', 'convert to', 'proselytiz', 'religious argument',
    'kill yourself', 'kill them', 'shoot them', 'bomb threat',
    'rape threat', 'sexual assault threat', 'send nudes', 'explicit sexual',
)
PROFANITY = {'fuck','fucking','shit','bullshit','bitch','asshole','bastard','cunt','motherfucker','damn','crap','piss'}
HATE_TERMS = {'nigger','nigga','faggot','kike','spic','chink','wetback','tranny'}
SEXUAL_TERMS = {'sex','sexual','sexuality','porn','pornography','xxx','blowjob','handjob','dickpic','sexting'}
VIOLENCE_TERMS = {'violence','violent','murder','mutilate','dismember','behead','massacre','stab','shoot','bomb'}
POLITICAL_TERMS = {'politics','political','democrat','republican','liberal','conservative','president','senator','congress','politician'}
RELIGION_DEBATE_TERMS = {'religion','religious','christianity','islam','judaism','hinduism','atheism','church','mosque','synagogue'}

class MessageInput(BaseModel):
    display_name: str = Field(min_length=2, max_length=24)
    body: str = Field(min_length=1, max_length=1000)
    room_id: str = Field(default='general', min_length=1, max_length=48)

def display_name(raw, owner):
    name = ' '.join(unicodedata.normalize('NFKC', raw).split())
    key = name.casefold()
    if not 2 <= len(name) <= 24 or not all(c.isalnum() or c in ' _-.' for c in name):
        raise HTTPException(422, 'Use 2–24 letters, numbers, spaces, dots, underscores or hyphens for your display name.')
    if not owner and key in {'admin', 'administrator', 'moderator', 'owner', 'spiritualvibz', 'spiritual vibz'}:
        raise HTTPException(422, 'Choose a different display name.')
    return name, key

def moderation_reason(body):
    normalized = unicodedata.normalize('NFKC', body).casefold()
    words = set(re.findall(r"[a-z0-9']+", normalized))
    if any(phrase in normalized for phrase in BLOCKED_PHRASES):
        return 'This message appears to contain a prohibited topic or unsafe phrase.'
    if words & HATE_TERMS:
        return 'Hate speech and slurs are not allowed.'
    if words & PROFANITY:
        return 'Profanity and abusive language are not allowed.'
    if words & SEXUAL_TERMS:
        return 'Explicit sexual content is not allowed.'
    if words & VIOLENCE_TERMS:
        return 'Violent content and threats are not allowed.'
    if words & POLITICAL_TERMS:
        return 'Political campaigning and political arguments are not allowed in community chat.'
    if words & RELIGION_DEBATE_TERMS:
        return 'Religious debates and proselytizing are not allowed. Keep discussion focused on the app topics.'
    return None

@router.get('/rooms')
def rooms(account=Depends(user)):
    return {'rooms': ROOMS}

@router.get('/messages')
def messages(room_id: str = Query(default='general'), account=Depends(user)):
    if room_id not in ROOM_IDS:
        raise HTTPException(404, 'Chat room not found.')
    with m.database() as db:
        profile = db.execute('SELECT display_name FROM chat_profiles WHERE user_id=?', (account['id'],)).fetchone()
        rows = db.execute('''SELECT c.id,c.user_id,c.body,c.created_at,c.room_id,p.display_name,a.admin
            FROM chat_messages c JOIN chat_profiles p ON p.user_id=c.user_id
            JOIN members a ON a.id=c.user_id
            WHERE a.disabled=0 AND c.room_id=? ORDER BY c.created_at DESC,c.id DESC LIMIT 60''', (room_id,)).fetchall()
    return {
        'room_id': room_id,
        'display_name': profile['display_name'] if profile else '',
        'messages': [
            {'id': row['id'], 'room_id':row['room_id'], 'display_name': row['display_name'], 'body': row['body'],
             'created_at': row['created_at'], 'owner': bool(row['admin']),
             'mine': row['user_id'] == account['id'],
             'can_remove': bool(account['admin'] or row['user_id'] == account['id'])}
            for row in reversed(rows)
        ],
    }

@router.post('/messages', status_code=201)
def post_message(message: MessageInput, account=Depends(user)):
    if message.room_id not in ROOM_IDS:
        raise HTTPException(404, 'Choose one of the available community rooms.')
    name, key = display_name(message.display_name, account['admin'])
    body = message.body.strip()
    if not body:
        raise HTTPException(422, 'Write a message before sending.')
    reason = moderation_reason(body)
    if reason:
        raise HTTPException(422, reason)
    if not m.rate_limit('chat-write:'+str(account['id']), maximum=8, seconds=30):
        raise HTTPException(429, 'Wait a moment before sending another message.')
    try:
        with m.database() as db:
            db.execute('BEGIN IMMEDIATE')
            db.execute('''INSERT INTO chat_profiles(user_id,display_name,name_key) VALUES(?,?,?)
                ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,name_key=excluded.name_key''',
                       (account['id'], name, key))
            db.execute('INSERT INTO chat_messages(id,user_id,body,created_at,room_id) VALUES(?,?,?,?,?)',
                       (str(uuid4()), account['id'], body, time.time_ns() // 1_000_000, message.room_id))
    except sqlite3.IntegrityError:
        raise HTTPException(409, 'This display name is in use. Choose another name.') from None
    return {'ok': True}

@router.delete('/messages/{message_id}')
def remove_message(message_id: UUID, account=Depends(user)):
    with m.database() as db:
        result = db.execute('DELETE FROM chat_messages WHERE id=? AND (user_id=? OR ?=1)',
                            (str(message_id), account['id'], int(account['admin'])))
        if result.rowcount == 0:
            raise HTTPException(404, 'Message not found.')
    return {'ok': True}
