from backend.tests.test_memberships import setup, signup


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
