"""The shared text room is open to signed-in accounts."""

import sqlite3
import time
import unicodedata
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .accounts import user
from ..services import memberships as m

router = APIRouter(prefix='/api/account/chat', tags=['Community chat'])


class MessageInput(BaseModel):
    display_name: str = Field(min_length=2, max_length=24)
    body: str = Field(min_length=1, max_length=1000)


def display_name(raw, owner):
    name = ' '.join(unicodedata.normalize('NFKC', raw).split())
    key = name.casefold()
    if not 2 <= len(name) <= 24 or not all(c.isalnum() or c in ' _-.' for c in name):
        raise HTTPException(422, 'Use 2–24 letters, numbers, spaces, dots, underscores or hyphens for your display name.')
    if not owner and key in {'admin', 'administrator', 'moderator', 'owner', 'spiritualvibz', 'spiritual vibz'}:
        raise HTTPException(422, 'Choose a different display name.')
    return name, key


@router.get('/messages')
def messages(account=Depends(user)):
    with m.database() as db:
        profile = db.execute('SELECT display_name FROM chat_profiles WHERE user_id=?', (account['id'],)).fetchone()
        rows = db.execute('''SELECT c.id,c.user_id,c.body,c.created_at,p.display_name,a.admin
            FROM chat_messages c JOIN chat_profiles p ON p.user_id=c.user_id
            JOIN members a ON a.id=c.user_id
            WHERE a.disabled=0 ORDER BY c.created_at DESC,c.id DESC LIMIT 60''').fetchall()
    return {
        'display_name': profile['display_name'] if profile else '',
        'messages': [
            {'id': row['id'], 'display_name': row['display_name'], 'body': row['body'],
             'created_at': row['created_at'], 'owner': bool(row['admin']),
             'mine': row['user_id'] == account['id'],
             'can_remove': bool(account['admin'] or row['user_id'] == account['id'])}
            for row in reversed(rows)
        ],
    }


@router.post('/messages', status_code=201)
def post_message(message: MessageInput, account=Depends(user)):
    name, key = display_name(message.display_name, account['admin'])
    body = message.body.strip()
    if not body:
        raise HTTPException(422, 'Write a message before sending.')
    if not m.rate_limit('chat-write:'+str(account['id']), maximum=8, seconds=30):
        raise HTTPException(429, 'Wait a moment before sending another message.')
    try:
        with m.database() as db:
            db.execute('BEGIN IMMEDIATE')
            db.execute('''INSERT INTO chat_profiles(user_id,display_name,name_key) VALUES(?,?,?)
                ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,name_key=excluded.name_key''',
                       (account['id'], name, key))
            db.execute('INSERT INTO chat_messages(id,user_id,body,created_at) VALUES(?,?,?,?)',
                       (str(uuid4()), account['id'], body, time.time_ns() // 1_000_000))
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
