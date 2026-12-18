"""Topic-based community chat for signed-in Spiritual Vibz members."""
import re
import json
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
        rows = db.execute('''SELECT c.id,c.user_id,c.body,c.created_at,c.room_id,p.display_name,p.avatar_url,a.admin
            FROM chat_messages c JOIN chat_profiles p ON p.user_id=c.user_id
            JOIN members a ON a.id=c.user_id
            WHERE a.disabled=0 AND c.room_id=? AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE
              (b.blocker_id=? AND b.blocked_id=c.user_id) OR (b.blocker_id=c.user_id AND b.blocked_id=?))
            ORDER BY c.created_at DESC,c.id DESC LIMIT 60''', (room_id,account['id'],account['id'])).fetchall()
    return {
        'room_id': room_id,
        'display_name': profile['display_name'] if profile else '',
        'messages': [
            {'id': row['id'], 'room_id':row['room_id'], 'display_name': row['display_name'], 'profile_id': row['user_id'], 'avatar_url': row['avatar_url'], 'body': row['body'],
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


# Profile fields are plain text. The optional CSS editor accepts only a small
# allowlist of presentation declarations; HTML, scripts, URLs and selectors
# are never stored or rendered as executable markup.
PROFILE_THEMES = {'cosmic','neon','sunset','ocean','lavender','custom'}
CSS_PROPERTIES = {'background','background-color','color','font-family','border-color',
                  'border-radius','accent-color','box-shadow','letter-spacing'}
CSS_VALUE = re.compile(r'^[a-zA-Z0-9#(),.% _-]{1,160}$')

class ProfileInput(BaseModel):
    display_name: str = Field(min_length=2, max_length=24)
    avatar_url: str = Field(default='', max_length=500)
    tagline: str = Field(default='', max_length=120)
    location: str = Field(default='', max_length=80)
    mood: str = Field(default='', max_length=40)
    bio: str = Field(default='', max_length=240)
    about_me: str = Field(default='', max_length=2000)
    who_to_meet: str = Field(default='', max_length=1000)
    interests: dict[str, str] = Field(default_factory=dict)
    profile_theme: str = Field(default='cosmic', max_length=24)
    profile_custom_css: str = Field(default='', max_length=1200)
    song_url: str = Field(default='', max_length=500)
    song_title: str = Field(default='', max_length=120)
    song_artist: str = Field(default='', max_length=120)
    song_art_url: str = Field(default='', max_length=500)

class TextInput(BaseModel):
    body: str = Field(min_length=1, max_length=1000)

class TopEightInput(BaseModel):
    rank: int | None = Field(default=None, ge=1, le=8)

def safe_https_url(value, label):
    value = value.strip()
    if not value:
        return ''
    from urllib.parse import urlsplit
    parsed = urlsplit(value)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password:
        raise HTTPException(422, f'{label} must be a valid HTTPS URL.')
    return value

def safe_profile_css(raw):
    raw = raw.strip()
    if not raw:
        return ''
    if any(token in raw.casefold() for token in ('url(', 'expression', '@import', 'javascript', '</style', '<script', 'behavior:', 'position:fixed')):
        raise HTTPException(422, 'Use simple color, font and decoration declarations only. HTML, URLs and executable CSS are not allowed.')
    declarations = []
    for item in raw.split(';'):
        item = item.strip()
        if not item:
            continue
        if ':' not in item:
            raise HTTPException(422, 'Enter CSS as property: value declarations separated by semicolons.')
        prop, value = (part.strip() for part in item.split(':', 1))
        prop = prop.lower()
        if prop not in CSS_PROPERTIES or not CSS_VALUE.fullmatch(value):
            raise HTTPException(422, 'That CSS property or value is not supported. Try color, background-color, font-family or border-radius.')
        declarations.append(f'{prop}: {value}')
    return '; '.join(declarations)[:1200]

def ensure_profile(db, account):
    row = db.execute('SELECT * FROM chat_profiles WHERE user_id=?', (account['id'],)).fetchone()
    if row:
        return row
    name = f'Member{account["id"]}'
    db.execute('INSERT INTO chat_profiles(user_id,display_name,name_key) VALUES(?,?,?)',
               (account['id'], name, name.casefold()))
    return db.execute('SELECT * FROM chat_profiles WHERE user_id=?', (account['id'],)).fetchone()

def are_friends(db, first, second):
    return bool(db.execute("SELECT 1 FROM friendships WHERE user_id=? AND friend_user_id=? AND status='accepted'",
                           (first, second)).fetchone())

def blocked_either_way(db, first, second):
    return bool(db.execute('SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)',
                           (first, second, second, first)).fetchone())

def public_profile(row):
    try:
        interests = json.loads(row['interests_json'] or '{}')
        if not isinstance(interests, dict):
            interests = {}
    except (ValueError, TypeError):
        interests = {}
    return {
        'id': row['user_id'], 'display_name': row['display_name'], 'avatar_url': row['avatar_url'],
        'tagline': row['tagline'], 'location': row['location'], 'mood': row['mood'],
        'bio': row['bio'], 'about_me': row['about_me'], 'who_to_meet': row['who_to_meet'],
        'interests': interests, 'profile_theme': row['profile_theme'],
        'profile_custom_css': row['profile_custom_css'], 'song_url': row['song_url'],
        'song_title': row['song_title'], 'song_artist': row['song_artist'],
        'song_art_url': row['song_art_url'], 'updated_at': row['updated_at']
    }

@router.get('/profile')
def own_profile(account=Depends(user)):
    with m.database() as db:
        row = db.execute('SELECT * FROM chat_profiles WHERE user_id=?', (account['id'],)).fetchone()
        if not row or (row['display_name'] == f"Member{account['id']}" and not row['updated_at'] and not row['avatar_url'] and not row['tagline'] and not row['bio'] and row['interests_json'] in (None, '', '{}')):
            return {'exists': False}
        profile = public_profile(row)
        profile['exists'] = True
        return profile

@router.put('/profile')
def update_profile(body: ProfileInput, account=Depends(user)):
    name, key = display_name(body.display_name, account['admin'])
    if body.profile_theme not in PROFILE_THEMES:
        raise HTTPException(422, 'Choose one of the available profile themes.')
    if len(body.interests) > 12 or any(len(str(k)) > 30 or len(str(v)) > 120 for k,v in body.interests.items()):
        raise HTTPException(422, 'Keep up to 12 interests, with short labels and descriptions.')
    interests = {str(k).strip(): str(v).strip() for k,v in body.interests.items() if str(k).strip() and str(v).strip()}
    avatar = safe_https_url(body.avatar_url, 'Profile image')
    song = safe_https_url(body.song_url, 'Profile song')
    art = safe_https_url(body.song_art_url, 'Song artwork')
    css = safe_profile_css(body.profile_custom_css)
    stamp = time.time_ns() // 1_000_000
    try:
        with m.database() as db:
            db.execute('''INSERT INTO chat_profiles(user_id,display_name,name_key,avatar_url,tagline,location,mood,bio,
                about_me,who_to_meet,interests_json,profile_theme,profile_custom_css,song_url,song_title,song_artist,song_art_url,updated_at)
                VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,name_key=excluded.name_key,
                avatar_url=excluded.avatar_url,tagline=excluded.tagline,location=excluded.location,mood=excluded.mood,
                bio=excluded.bio,about_me=excluded.about_me,who_to_meet=excluded.who_to_meet,
                interests_json=excluded.interests_json,profile_theme=excluded.profile_theme,
                profile_custom_css=excluded.profile_custom_css,song_url=excluded.song_url,song_title=excluded.song_title,
                song_artist=excluded.song_artist,song_art_url=excluded.song_art_url,updated_at=excluded.updated_at''',
                (account['id'],name,key,avatar,body.tagline.strip(),body.location.strip(),body.mood.strip(),
                 body.bio.strip(),body.about_me.strip(),body.who_to_meet.strip(),json.dumps(interests),
                 body.profile_theme,css,song,body.song_title.strip(),body.song_artist.strip(),art,stamp))
            return public_profile(db.execute('SELECT * FROM chat_profiles WHERE user_id=?',(account['id'],)).fetchone())
    except sqlite3.IntegrityError:
        raise HTTPException(409, 'That display name is already in use.') from None

@router.get('/profiles/{profile_id}')
def get_profile(profile_id: int, account=Depends(user)):
    if profile_id < 1:
        raise HTTPException(404, 'Profile not found.')
    with m.database() as db:
        owner = db.execute('SELECT id FROM members WHERE id=? AND disabled=0',(profile_id,)).fetchone()
        if not owner:
            raise HTTPException(404, 'Profile not found.')
        row = db.execute('SELECT * FROM chat_profiles WHERE user_id=?',(profile_id,)).fetchone()
        if not row:
            row = ensure_profile(db, {'id': profile_id})
        if blocked_either_way(db,account['id'],profile_id):
            raise HTTPException(404, 'Profile not found.')
        friends = db.execute("""SELECT p.user_id,p.display_name,p.avatar_url,f.top_8_rank
            FROM friendships f JOIN chat_profiles p ON p.user_id=f.friend_user_id
            JOIN members a ON a.id=p.user_id
            WHERE f.user_id=? AND f.status='accepted' AND a.disabled=0
            ORDER BY CASE WHEN f.top_8_rank IS NULL THEN 99 ELSE f.top_8_rank END,p.display_name LIMIT 8""",(profile_id,)).fetchall()
        count = db.execute("SELECT COUNT(*) FROM friendships WHERE user_id=? AND status='accepted'",(profile_id,)).fetchone()[0]
        relation = db.execute('SELECT status FROM friendships WHERE user_id=? AND friend_user_id=?',(account['id'],profile_id)).fetchone()
        incoming = db.execute('SELECT status FROM friendships WHERE user_id=? AND friend_user_id=?',(profile_id,account['id'])).fetchone()
        profile = public_profile(row)
        profile.update({'friends_count':count,'top_friends':[{'id':f['user_id'],'display_name':f['display_name'],'avatar_url':f['avatar_url'],'rank':f['top_8_rank']} for f in friends],
            'is_self':account['id']==profile_id,'friend_status':relation['status'] if relation else ('incoming' if incoming and incoming['status']=='pending' else 'none'),
            'can_comment':account['id']==profile_id or are_friends(db,account['id'],profile_id),
            'can_message':are_friends(db,account['id'],profile_id),
            'is_favorite':bool(db.execute('SELECT 1 FROM profile_favorites WHERE user_id=? AND favorite_user_id=?',(account['id'],profile_id)).fetchone())})
        return profile

@router.get('/friends')
def list_friends(account=Depends(user)):
    with m.database() as db:
        rows=db.execute("""SELECT f.user_id,f.friend_user_id,f.status,f.top_8_rank,f.created_at,
            p.display_name,p.avatar_url FROM friendships f JOIN chat_profiles p ON p.user_id=
            CASE WHEN f.user_id=? THEN f.friend_user_id ELSE f.user_id END
            WHERE (f.user_id=? AND f.status IN ('accepted','pending')) OR (f.friend_user_id=? AND f.status='pending')
            ORDER BY f.status,f.created_at DESC""",(account['id'],account['id'],account['id'])).fetchall()
        return {'friends':[{'id':r['friend_user_id'] if r['user_id']==account['id'] else r['user_id'],
            'display_name':r['display_name'],'avatar_url':r['avatar_url'],'status':r['status'],
            'top_8_rank':r['top_8_rank'],'direction':'outgoing' if r['user_id']==account['id'] else 'incoming'} for r in rows]}

@router.post('/friends/{target_id}',status_code=201)
def request_friend(target_id:int,account=Depends(user)):
    if target_id==account['id']:raise HTTPException(422,'You cannot add your own profile.')
    if not m.rate_limit('friend-request:'+str(account['id']),maximum=20,seconds=3600):
        raise HTTPException(429,'You have sent several friend requests. Try again later.')
    with m.database() as db:
        ensure_profile(db, account)
        if not db.execute('SELECT id FROM members WHERE id=? AND disabled=0',(target_id,)).fetchone():raise HTTPException(404,'Member not found.')
        ensure_profile(db, {'id': target_id})
        if blocked_either_way(db,account['id'],target_id):raise HTTPException(403,'This connection is unavailable.')
        if are_friends(db,account['id'],target_id):return {'ok':True,'status':'accepted'}
        incoming=db.execute("SELECT status FROM friendships WHERE user_id=? AND friend_user_id=?",(target_id,account['id'])).fetchone()
        if incoming and incoming['status']=='pending':
            stamp=time.time_ns()//1_000_000
            db.execute("UPDATE friendships SET status='accepted',updated_at=? WHERE user_id=? AND friend_user_id=?",(stamp,target_id,account['id']))
            db.execute("INSERT INTO friendships(user_id,friend_user_id,status,created_at,updated_at) VALUES(?,?,'accepted',?,?) ON CONFLICT(user_id,friend_user_id) DO UPDATE SET status='accepted',updated_at=excluded.updated_at",(account['id'],target_id,stamp,stamp))
            return {'ok':True,'status':'accepted'}
        stamp=time.time_ns()//1_000_000
        db.execute("INSERT INTO friendships(user_id,friend_user_id,status,created_at,updated_at) VALUES(?,?,'pending',?,?) ON CONFLICT(user_id,friend_user_id) DO NOTHING",(account['id'],target_id,stamp,stamp))
        return {'ok':True,'status':'pending'}

@router.put('/friends/{target_id}/accept')
def accept_friend(target_id:int,account=Depends(user)):
    with m.database() as db:
        if blocked_either_way(db,account['id'],target_id):raise HTTPException(403,'This connection is unavailable.')
        row=db.execute("SELECT status FROM friendships WHERE user_id=? AND friend_user_id=?",(target_id,account['id'])).fetchone()
        if not row or row['status']!='pending':raise HTTPException(404,'Friend request not found.')
        stamp=time.time_ns()//1_000_000
        db.execute("UPDATE friendships SET status='accepted',updated_at=? WHERE user_id=? AND friend_user_id=?",(stamp,target_id,account['id']))
        db.execute("INSERT INTO friendships(user_id,friend_user_id,status,created_at,updated_at) VALUES(?,?,'accepted',?,?) ON CONFLICT(user_id,friend_user_id) DO UPDATE SET status='accepted',updated_at=excluded.updated_at",(account['id'],target_id,stamp,stamp))
    return {'ok':True}

@router.delete('/friends/{target_id}')
def remove_friend(target_id:int,account=Depends(user)):
    with m.database() as db:
        db.execute('DELETE FROM friendships WHERE (user_id=? AND friend_user_id=?) OR (user_id=? AND friend_user_id=?)',(account['id'],target_id,target_id,account['id']))
    return {'ok':True}

@router.put('/friends/{target_id}/top8')
def rank_friend(target_id:int,body:TopEightInput,account=Depends(user)):
    with m.database() as db:
        if not are_friends(db,account['id'],target_id):raise HTTPException(403,'Only accepted friends can be ranked.')
        db.execute('UPDATE friendships SET top_8_rank=NULL,updated_at=? WHERE user_id=? AND top_8_rank=?',(time.time_ns()//1_000_000,account['id'],body.rank))
        db.execute('UPDATE friendships SET top_8_rank=?,updated_at=? WHERE user_id=? AND friend_user_id=?',(body.rank,time.time_ns()//1_000_000,account['id'],target_id))
    return {'ok':True}


@router.post('/favorites/{target_id}')
def add_favorite(target_id:int,account=Depends(user)):
    if target_id==account['id']:raise HTTPException(422,'You cannot favorite your own profile.')
    with m.database() as db:
        if not db.execute('SELECT id FROM members WHERE id=? AND disabled=0',(target_id,)).fetchone():raise HTTPException(404,'Member not found.')
        if blocked_either_way(db,account['id'],target_id):raise HTTPException(404,'Member not found.')
        db.execute('INSERT INTO profile_favorites(user_id,favorite_user_id,created_at) VALUES(?,?,?) ON CONFLICT(user_id,favorite_user_id) DO NOTHING',(account['id'],target_id,time.time_ns()//1_000_000))
    return {'ok':True}

@router.delete('/favorites/{target_id}')
def remove_favorite(target_id:int,account=Depends(user)):
    with m.database() as db:db.execute('DELETE FROM profile_favorites WHERE user_id=? AND favorite_user_id=?',(account['id'],target_id))
    return {'ok':True}

@router.post('/block/{target_id}')
def block_member(target_id:int,account=Depends(user)):
    if target_id==account['id']:raise HTTPException(422,'You cannot block yourself.')
    with m.database() as db:
        db.execute('INSERT INTO user_blocks(blocker_id,blocked_id,created_at) VALUES(?,?,?) ON CONFLICT(blocker_id,blocked_id) DO NOTHING',(account['id'],target_id,time.time_ns()//1_000_000))
        db.execute('DELETE FROM friendships WHERE (user_id=? AND friend_user_id=?) OR (user_id=? AND friend_user_id=?)',(account['id'],target_id,target_id,account['id']))
    return {'ok':True}

@router.delete('/block/{target_id}')
def unblock_member(target_id:int,account=Depends(user)):
    with m.database() as db:db.execute('DELETE FROM user_blocks WHERE blocker_id=? AND blocked_id=?',(account['id'],target_id))
    return {'ok':True}

@router.get('/profiles/{profile_id}/comments')
def profile_comments(profile_id:int,account=Depends(user)):
    with m.database() as db:
        if blocked_either_way(db,account['id'],profile_id):raise HTTPException(404,'Profile not found.')
        rows=db.execute("""SELECT c.id,c.commenter_id,c.body,c.created_at,p.display_name,p.avatar_url
            FROM profile_comments c JOIN chat_profiles p ON p.user_id=c.commenter_id
            JOIN members a ON a.id=c.commenter_id WHERE c.profile_owner_id=? AND a.disabled=0
            ORDER BY c.created_at DESC,c.id DESC LIMIT 40""",(profile_id,)).fetchall()
        return {'comments':[{'id':r['id'],'profile_id':r['commenter_id'],'display_name':r['display_name'],
            'avatar_url':r['avatar_url'],'body':r['body'],'created_at':r['created_at'],
            'can_remove':r['commenter_id']==account['id'] or profile_id==account['id'] or account['admin']} for r in rows]}

@router.post('/profiles/{profile_id}/comments',status_code=201)
def add_profile_comment(profile_id:int,body:TextInput,account=Depends(user)):
    text=body.body.strip()
    if not text:raise HTTPException(422,'Write a comment first.')
    reason=moderation_reason(text)
    if reason:raise HTTPException(422,reason)
    if profile_id!=account['id'] and not m.rate_limit('profile-comment:'+str(account['id']),maximum=8,seconds=60):
        raise HTTPException(429,'Wait before posting another profile comment.')
    with m.database() as db:
        if blocked_either_way(db,account['id'],profile_id):raise HTTPException(404,'Profile not found.')
        if not db.execute('SELECT id FROM members WHERE id=? AND disabled=0',(profile_id,)).fetchone():raise HTTPException(404,'Profile not found.')
        if profile_id!=account['id'] and not are_friends(db,account['id'],profile_id):raise HTTPException(403,'Only friends can leave profile comments.')
        ensure_profile(db,account)
        db.execute('INSERT INTO profile_comments(id,profile_owner_id,commenter_id,body,created_at) VALUES(?,?,?,?,?)',
                   (str(uuid4()),profile_id,account['id'],text,time.time_ns()//1_000_000))
    return {'ok':True}

@router.delete('/comments/{comment_id}')
def remove_profile_comment(comment_id:UUID,account=Depends(user)):
    with m.database() as db:
        result=db.execute('DELETE FROM profile_comments WHERE id=? AND (commenter_id=? OR profile_owner_id=? OR ?=1)',
            (str(comment_id),account['id'],account['id'],int(account['admin'])))
        if result.rowcount==0:raise HTTPException(404,'Comment not found.')
    return {'ok':True}

@router.get('/inbox')
def inbox(account=Depends(user)):
    with m.database() as db:
        rows=db.execute("""SELECT d.id,d.sender_id,d.recipient_id,d.body,d.created_at,d.read_at,p.display_name
            FROM direct_messages d JOIN chat_profiles p ON p.user_id=d.sender_id
            WHERE d.recipient_id=? AND NOT EXISTS(SELECT 1 FROM user_blocks b WHERE
              (b.blocker_id=d.sender_id AND b.blocked_id=d.recipient_id) OR
              (b.blocker_id=d.recipient_id AND b.blocked_id=d.sender_id))
            ORDER BY d.created_at DESC,d.id DESC LIMIT 60""",(account['id'],)).fetchall()
        return {'messages':[{'id':r['id'],'sender_id':r['sender_id'],'sender_name':r['display_name'],
            'body':r['body'],'created_at':r['created_at'],'read':bool(r['read_at'])} for r in rows]}


@router.get('/outbox')
def outbox(account=Depends(user)):
    with m.database() as db:
        rows=db.execute("""SELECT d.id,d.sender_id,d.recipient_id,d.body,d.created_at,p.display_name
            FROM direct_messages d JOIN chat_profiles p ON p.user_id=d.recipient_id
            WHERE d.sender_id=? AND NOT EXISTS(SELECT 1 FROM user_blocks b WHERE
              (b.blocker_id=d.sender_id AND b.blocked_id=d.recipient_id) OR
              (b.blocker_id=d.recipient_id AND b.blocked_id=d.sender_id))
            ORDER BY d.created_at DESC,d.id DESC LIMIT 60""",(account['id'],)).fetchall()
        return {'messages':[{'id':r['id'],'recipient_id':r['recipient_id'],'recipient_name':r['display_name'],
            'body':r['body'],'created_at':r['created_at']} for r in rows]}

@router.post('/messages/{target_id}',status_code=201)
def direct_message(target_id:int,body:TextInput,account=Depends(user)):
    text=body.body.strip()
    if not text:raise HTTPException(422,'Write a message first.')
    reason=moderation_reason(text)
    if reason:raise HTTPException(422,reason)
    if not m.rate_limit('direct-message:'+str(account['id']),maximum=12,seconds=60):
        raise HTTPException(429,'Wait before sending another private message.')
    with m.database() as db:
        ensure_profile(db, account)
        if blocked_either_way(db,account['id'],target_id):raise HTTPException(404,'Member not found.')
        if not are_friends(db,account['id'],target_id):raise HTTPException(403,'Private messages are available to accepted friends.')
        db.execute('INSERT INTO direct_messages(id,sender_id,recipient_id,body,created_at) VALUES(?,?,?,?,?)',
                   (str(uuid4()),account['id'],target_id,text,time.time_ns()//1_000_000))
    return {'ok':True}

@router.get('/bulletins')
def bulletins(account=Depends(user)):
    with m.database() as db:
        rows=db.execute("""SELECT b.id,b.user_id,b.body,b.created_at,b.expires_at,p.display_name,p.avatar_url
            FROM community_bulletins b JOIN chat_profiles p ON p.user_id=b.user_id
            WHERE b.expires_at>? AND (b.user_id=? OR EXISTS(SELECT 1 FROM friendships f
              WHERE f.user_id=? AND f.friend_user_id=b.user_id AND f.status='accepted'))
              AND NOT EXISTS(SELECT 1 FROM user_blocks x WHERE
              (x.blocker_id=? AND x.blocked_id=b.user_id) OR (x.blocker_id=b.user_id AND x.blocked_id=?))
            ORDER BY b.created_at DESC LIMIT 60""",(time.time_ns()//1_000_000,account['id'],account['id'],account['id'],account['id'])).fetchall()
        return {'bulletins':[{'id':r['id'],'user_id':r['user_id'],'display_name':r['display_name'],
            'avatar_url':r['avatar_url'],'body':r['body'],'created_at':r['created_at'],'expires_at':r['expires_at']} for r in rows]}

@router.post('/bulletins',status_code=201)
def post_bulletin(body:TextInput,account=Depends(user)):
    text=body.body.strip()
    if not text:raise HTTPException(422,'Write a bulletin first.')
    reason=moderation_reason(text)
    if reason:raise HTTPException(422,reason)
    if not m.rate_limit('bulletin:'+str(account['id']),maximum=5,seconds=3600):
        raise HTTPException(429,'You have reached the bulletin limit. Try again later.')
    stamp=time.time_ns()//1_000_000
    with m.database() as db:
        ensure_profile(db,account)
        db.execute('INSERT INTO community_bulletins(id,user_id,body,created_at,expires_at) VALUES(?,?,?,?,?)',
                   (str(uuid4()),account['id'],text,stamp,stamp+7*24*60*60*1000))
    return {'ok':True}

@router.delete('/bulletins/{bulletin_id}')
def delete_bulletin(bulletin_id:UUID,account=Depends(user)):
    with m.database() as db:
        result=db.execute('DELETE FROM community_bulletins WHERE id=? AND (user_id=? OR ?=1)',
                          (str(bulletin_id),account['id'],int(account['admin'])))
        if result.rowcount==0:raise HTTPException(404,'Bulletin not found.')
    return {'ok':True}
