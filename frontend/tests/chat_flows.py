"""Exercise the shared chat with two unpaid accounts and one owner."""

import os
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

import browser_flows


PASSWORD = 'local browser test password 77'


def sign_in(page, email):
    form = page.locator('[data-member-form=login]')
    form.locator('[name=email]').fill(email)
    form.locator('[name=password]').fill(PASSWORD)
    form.get_by_role('button', name='Log in', exact=True).click()
    page.locator('[data-chat-room]').wait_for()
    assert page.evaluate('location.hash') == '#chat'


def exercise(base, screenshots):
    screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.getenv('BROWSER_EXECUTABLE', '/usr/bin/chromium'),
            headless=True, args=['--no-sandbox'])
        errors = []
        a = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True).new_page()
        b = browser.new_context(viewport={'width': 320, 'height': 740}, has_touch=True).new_page()
        owner = browser.new_page(viewport={'width': 1440, 'height': 900})
        for page in (a, b, owner):
            page.on('pageerror', lambda error: errors.append(str(error)))

        a.goto(base + '/#home', wait_until='networkidle')
        a.locator('.bottomdock').get_by_role('button', name='Chat', exact=True).click()
        a.get_by_text('Log in or create a free account to join the room.').wait_for()
        a.get_by_role('button', name='Sign up', exact=True).click()
        form = a.locator('[data-member-form=register]')
        form.locator('[name=email]').fill('new-reader@example.test')
        form.locator('[name=password]').fill(PASSWORD)
        form.get_by_role('button', name='Create account', exact=True).click()
        sign_in(a, 'new-reader@example.test')
        assert not a.evaluate('Membership.user.active')
        assert a.locator('#membership-overlay').count() == 0

        b.goto(base + '/#chat', wait_until='networkidle')
        sign_in(b, 'second-reader@example.test')
        assert not b.evaluate('Membership.user.active')
        assert b.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert b.locator('body').evaluate('(body)=>getComputedStyle(body,"::before").backgroundImage.includes("scenes/chat.webp")')

        a.get_by_label('Display name').fill('Aster')
        a.get_by_label('Message', exact=True).fill('Hello from the garden <b>room</b>')
        a.get_by_role('button', name='Send', exact=True).click()
        b.get_by_text('Hello from the garden <b>room</b>', exact=True).wait_for()
        assert b.locator('.community-message p b').count() == 0
        assert 'new-reader@example.test' not in b.get_by_role('log').inner_text()
        assert b.get_by_role('button', name='Remove Message from Aster', exact=True).count() == 0

        b.get_by_label('Display name').fill('Nova')
        b.get_by_label('Message', exact=True).fill('Hi Aster, I can see your message.')
        b.get_by_role('button', name='Send', exact=True).click()
        a.get_by_text('Hi Aster, I can see your message.', exact=True).wait_for()
        a.evaluate('window.scrollTo({top:0,behavior:"instant"})')
        a.screenshot(path=screenshots / 'community-chat-phone.png')

        owner.goto(base + '/#chat', wait_until='networkidle')
        sign_in(owner, 'owner@example.test')
        owner.on('dialog', lambda dialog: dialog.accept())
        owner.get_by_role('button', name='Remove Message from Aster', exact=True).click()
        b.get_by_text('Hello from the garden <b>room</b>', exact=True).wait_for(state='detached')
        assert not errors, errors
        browser.close()
    print('PASS: free signup and sign-in, two-way live chat between unpaid accounts, private emails, plain text, and owner moderation.')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(prefix='sv-chat-browser-') as temporary:
        os.environ.update(
            MEMBERSHIP_REQUIRED='true',
            MEMBERSHIP_DB_PATH=str(Path(temporary) / 'members.db'),
            MEMBERSHIP_USER_DATA_DIR=str(Path(temporary) / 'users'),
            MEMBERSHIP_PUBLIC_URL='https://example.test',
            MEMBERSHIP_SUPPORT_EMAIL='owner@example.test',
        )
        from backend.services import memberships as m

        password = m.password_hash(PASSWORD)
        with m.database() as db:
            db.execute('INSERT INTO members(email,password,admin,created) VALUES(?,?,1,?)',
                       ('owner@example.test', password, m.now()))
            db.execute('INSERT INTO members(email,password,created) VALUES(?,?,?)',
                       ('second-reader@example.test', password, m.now()))
        browser_flows.exercise = exercise
        browser_flows.main()
