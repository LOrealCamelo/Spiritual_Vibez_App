from backend.tests.test_memberships import setup, signup
from backend.routers.chat import ensure_profile
from backend.services import memberships as membership_service


PATH = '/api/account/chat/messages'


def test_room_is_available_to_signed_in_accounts_and_keeps_emails_private(setup):
    client, owner = setup
    a = signup(client, 'reader-a@example.test')
    b = signup(client, 'reader-b@example.test')
    assert client.get(PATH).status_code == 401
    assert client.post(PATH, json={'display_name': 'Aster', 'body': 'Hello!'}).status_code == 401
    assert client.get('/api/tarot/cards', headers=a).status_code == 403
    assert client.get('/api/account/config').json()['chat_available']

    sent = client.post(PATH, headers=a, json={'display_name': 'Aster', 'body': 'Hello, room!'})
    assert sent.status_code == 201
    feed = client.get(PATH, headers=b).json()
    message = feed['messages'][0]
    assert message['display_name'] == 'Aster' and message['body'] == 'Hello, room!'
    assert not message['mine'] and not message['can_remove']
    assert 'email' not in message and 'user_id' not in message
    assert client.get(PATH, headers=a).json()['display_name'] == 'Aster'
    assert client.post(PATH, headers=b, json={'display_name': 'aster', 'body': 'Different reader'}).status_code == 409
    assert client.delete(f"{PATH}/{message['id']}", headers=b).status_code == 404
    assert client.delete(f"{PATH}/{message['id']}", headers=owner).status_code == 200
    assert client.get(PATH, headers=a).json()['messages'] == []


def test_chat_validation_and_rate_limit(setup):
    client, _ = setup
    member = signup(client)
    assert client.post(PATH, headers=member, json={'display_name': 'Owner', 'body': 'Claim'}).status_code == 422
    assert client.post(PATH, headers=member, json={'display_name': 'Nova', 'body': '   '}).status_code == 422
    for i in range(8):
        assert client.post(PATH, headers=member, json={'display_name': 'Nova', 'body': f'Hello {i}'}).status_code == 201
    assert client.post(PATH, headers=member, json={'display_name': 'Nova', 'body': 'Again'}).status_code == 429
    messages = client.get(PATH, headers=member).json()['messages']
    assert len(messages) == 8
    assert all(message['can_remove'] and message['mine'] for message in messages)
    assert client.delete(f"{PATH}/{messages[0]['id']}", headers=member).status_code == 200


def test_topic_rooms_are_isolated_and_moderation_blocks_prohibited_topics(setup):
    client, _ = setup
    member = signup(client, 'topic-reader@example.test')
    rooms = client.get('/api/account/chat/rooms', headers=member)
    assert rooms.status_code == 200
    room_ids = {room['id'] for room in rooms.json()['rooms']}
    assert {'tarot', 'cosmos-transits', 'moon-phases', 'numerology', 'general'} <= room_ids

    sent = client.post(PATH, headers=member, json={
        'display_name': 'LunaReader', 'body': 'I pulled The Star today and it made me think about hope.',
        'room_id': 'tarot'
    })
    assert sent.status_code == 201
    tarot = client.get(PATH+'?room_id=tarot', headers=member).json()
    general = client.get(PATH+'?room_id=general', headers=member).json()
    assert len(tarot['messages']) == 1
    assert tarot['messages'][0]['room_id'] == 'tarot'
    assert general['messages'] == []

    blocked = [
        'Let us debate the election and political parties.',
        'Religious debate about Christianity is not allowed here.',
        'Send nudes to me.',
        'I will kill them.',
        'You are a nigger.',
        'You are a fucking idiot.',
    ]
    for body in blocked:
        response = client.post(PATH, headers=member, json={
            'display_name': 'LunaReader', 'body': body, 'room_id': 'tarot'
        })
        assert response.status_code == 422, body

    assert client.post(PATH, headers=member, json={
        'display_name': 'LunaReader', 'body': 'I love learning about the Moon phases and tarot symbols.',
        'room_id': 'moon-phases'
    }).status_code == 201
    assert client.post(PATH, headers=member, json={
        'display_name': 'LunaReader', 'body': 'A helpful topic.',
        'room_id': 'not-a-room'
    }).status_code == 404


def test_member_profiles_friendships_top8_comments_bulletins_and_private_messages(setup):
    client, _ = setup
    alice = signup(client, 'profile-alice@example.test')
    bob = signup(client, 'profile-bob@example.test')
    alice_id = client.get('/api/account/me', headers=alice).json()['id']
    bob_id = client.get('/api/account/me', headers=bob).json()['id']

    saved = client.put('/api/account/chat/profile', headers=alice, json={
        'display_name': 'AsterNova',
        'tagline': 'Moon watcher and tarot learner',
        'location': 'New York',
        'mood': 'Curious',
        'bio': 'Learning astrology and tarot.',
        'about_me': 'I love the night sky and creative projects.',
        'who_to_meet': 'Kind people who enjoy learning.',
        'interests': {'Tarot': 'Card meanings', 'Cosmos': 'Planetary transits'},
        'profile_theme': 'neon',
        'profile_custom_css': 'color: #ffffff; border-radius: 20px',
        'song_url': 'https://cdn.example.test/profile-song.mp3',
        'song_title': 'Night Drive',
        'song_artist': 'Example Artist',
        'song_art_url': 'https://cdn.example.test/cover.png',
    })
    assert saved.status_code == 200
    assert saved.json()['display_name'] == 'AsterNova'
    assert saved.json()['interests']['Tarot'] == 'Card meanings'

    unsafe = client.put('/api/account/chat/profile', headers=alice, json={
        'display_name': 'AsterNova', 'profile_custom_css': 'background: url(javascript:alert(1))'
    })
    assert unsafe.status_code == 422

    request = client.post(f'/api/account/chat/friends/{alice_id}', headers=bob, json={})
    assert request.status_code == 201 and request.json()['status'] == 'pending'
    incoming = client.get('/api/account/chat/friends', headers=alice).json()['friends']
    assert any(item['id'] == bob_id and item['direction'] == 'incoming' for item in incoming)
    assert client.put(f'/api/account/chat/friends/{bob_id}/accept', headers=alice).status_code == 200
    assert client.put(f'/api/account/chat/friends/{bob_id}/top8', headers=alice, json={'rank': 1}).status_code == 200

    assert client.post(f'/api/account/chat/favorites/{alice_id}', headers=bob, json={}).status_code == 200
    public = client.get(f'/api/account/chat/profiles/{alice_id}', headers=bob).json()
    assert public['is_favorite']
    assert public['display_name'] == 'AsterNova'
    assert public['top_friends'][0]['id'] == bob_id
    assert public['can_comment'] and public['can_message']

    comment = client.post(f'/api/account/chat/profiles/{alice_id}/comments', headers=bob,
                          json={'body': 'Love your profile!'})
    assert comment.status_code == 201
    wall = client.get(f'/api/account/chat/profiles/{alice_id}/comments', headers=alice).json()
    assert wall['comments'][0]['body'] == 'Love your profile!'

    dm = client.post(f'/api/account/chat/messages/{alice_id}', headers=bob,
                     json={'body': 'Hello privately.'})
    assert dm.status_code == 201
    inbox = client.get('/api/account/chat/inbox', headers=alice).json()
    assert inbox['messages'][0]['body'] == 'Hello privately.'

    bulletin = client.post('/api/account/chat/bulletins', headers=bob,
                           json={'body': 'New tarot study group this week!'})
    assert bulletin.status_code == 201
    feed = client.get('/api/account/chat/bulletins', headers=alice).json()
    assert any(item['body'] == 'New tarot study group this week!' for item in feed['bulletins'])


def test_new_member_is_prompted_to_create_profile_instead_of_getting_a_fake_default(setup):
    client, _ = setup
    member = signup(client, 'new-profile@example.test')
    response = client.get('/api/account/chat/profile', headers=member)
    assert response.status_code == 200
    assert response.json() == {'exists': False}
    account = client.get('/api/account/me', headers=member).json()
    with membership_service.database() as db:
        ensure_profile(db, account)  # legacy placeholder created by the previous GET flow
    assert client.get('/api/account/chat/profile', headers=member).json() == {'exists': False}
    created = client.put('/api/account/chat/profile', headers=member, json={
        'display_name': 'MoonGarden', 'tagline': 'Learning the cosmos'
    })
    assert created.status_code == 200
    assert created.json()['display_name'] == 'MoonGarden'
    assert client.get('/api/account/chat/profile', headers=member).json()['display_name'] == 'MoonGarden'
