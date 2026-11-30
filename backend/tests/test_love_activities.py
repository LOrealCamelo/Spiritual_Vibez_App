"""Real provider response shapes; no invented live listings or leaked provider keys."""
from datetime import datetime, timezone
import httpx
import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.routers import love


class Provider:
    def __init__(self,*args,**kwargs):pass
    async def __aenter__(self):return self
    async def __aexit__(self,*args):pass
    async def post(self,url,**kwargs):
        assert url=='https://overpass-api.de/api/interpreter'
        assert '["amenity"~"^(restaurant|cafe|pub|bar|food_court)$"]' in kwargs['data']['data']
        return httpx.Response(200,request=httpx.Request('POST',url),json={'elements':[
          {'type':'node','id':123,'tags':{'name':'Provider café','opening_hours':'Mo-Fr 10:00-18:00'}},
          {'type':'unknown','id':1,'tags':{'name':'Skip invalid object'}}]})
    async def get(self,url,params):
        assert params['apikey']=='test-private-key'
        assert params['startDateTime'].endswith('Z') and params['radius']=='50'
        return httpx.Response(200,request=httpx.Request('GET',url),json={'_embedded':{'events':[
          {'name':'Provider event','url':'https://www.ticketmaster.com/event/123','dates':{'start':{'localDate':'2026-12-01'},'status':{'code':'onsale'}},'_embedded':{'venues':[{'name':'Test venue'}]}},
          {'name':'Unsafe URL','url':'javascript:alert(1)'}]}})


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv('MEMBERSHIP_REQUIRED','false')
    monkeypatch.delenv('TICKETMASTER_API_KEY',raising=False)
    monkeypatch.setattr(love.httpx,'AsyncClient',Provider)
    love._cache.clear()
    with TestClient(app) as client:yield client
    love._cache.clear()


def test_places_are_distinct_from_scheduled_events_and_search_links(client):
    response=client.get('/api/love/activities?place_id=5128581&category=food')
    assert response.status_code==200
    data=response.json()
    assert data['places'][0]['name']=='Provider café'
    assert data['places'][0]['url']=='https://www.openstreetmap.org/node/123'
    assert data['events']==[]
    assert any('not connected' in n for n in data['notices'])
    assert data['search_links'] and data['checked_at']


def test_provider_events_are_filtered_and_key_stays_private(client,monkeypatch):
    monkeypatch.setenv('TICKETMASTER_API_KEY','test-private-key')
    response=client.get('/api/love/activities?place_id=5128581&category=food')
    assert response.status_code==200
    assert [e['name'] for e in response.json()['events']]==['Provider event']
    assert 'test-private-key' not in response.text


def test_category_and_location_are_validated(client):
    assert len(client.get('/api/love/categories').json())==14
    assert client.get('/api/love/activities?place_id=5128581&category=evil').status_code==422
    assert client.get('/api/love/activities?place_id=invalid').status_code==422


def test_upstream_failure_returns_honest_unavailable_state(client,monkeypatch):
    async def failed(*args,**kwargs):raise httpx.ConnectError('provider unavailable')
    monkeypatch.setattr(Provider,'post',failed)
    data=client.get('/api/love/activities?place_id=5128581').json()
    assert data['places']==[] and data['events']==[]
    assert any('temporarily unavailable' in n for n in data['notices'])


def test_typed_location_search_disambiguates_without_country_dropdown(client):
    data = client.get('/api/love/locations', params={'query':'Utica, New York'}).json()
    assert any(p['place_id']=='5142056' and p['timezone']=='America/New_York' for p in data['places'])
    assert all('New York' in p['label'] for p in data['places'])
    assert client.get('/api/love/locations?query=x').status_code==422
    assert client.get('/api/love/locations?query=xxunlistedtownxx').json()['places']==[]


def test_all_activities_uses_one_broad_query_and_local_date_range(client,monkeypatch):
    class Clock(datetime):
        @classmethod
        def now(cls,tz=None):return datetime(2026,11,30,tzinfo=timezone.utc)
    monkeypatch.setattr(love,'datetime',Clock)
    queries=[];event_queries=[]
    async def places(self,url,**kwargs):
        queries.append(kwargs['data']['data'])
        return httpx.Response(200,request=httpx.Request('POST',url),json={'elements':[]})
    async def events(self,url,params):
        event_queries.append(params)
        return httpx.Response(200,request=httpx.Request('GET',url),json={})
    monkeypatch.setattr(Provider,'post',places)
    monkeypatch.setattr(Provider,'get',events)
    monkeypatch.setenv('TICKETMASTER_API_KEY','test-private-key')
    params={'place_id':'5128581','category':'all','start_date':'2027-07-01','end_date':'2027-07-03'}
    response=client.get('/api/love/activities',params=params)
    assert response.status_code==200
    assert len(queries)==1 and 'restaurant' in queries[0] and 'waterfall' in queries[0] and 'winery' in queries[0]
    assert event_queries[0]['startDateTime']=='2027-07-01T04:00:00Z'
    assert event_queries[0]['endDateTime']=='2027-07-04T03:59:59Z'
    assert 'keyword' not in event_queries[0]  # All categories, rather than only food.
    client.get('/api/love/activities',params=params)
    assert len(queries)==1
    client.get('/api/love/activities',params={**params,'end_date':'2027-07-04'})
    assert len(queries)==2  # Distinct date ranges must not share cached events.


def test_invalid_activity_date_ranges_are_rejected(client):
    for dates in [{'end_date':'2027-07-01'}, {'start_date':'2027-07-02','end_date':'2027-07-01'}, {'start_date':'2027-01-01','end_date':'2029-01-01'}]:
        assert client.get('/api/love/activities',params={'place_id':'5128581','category':'all',**dates}).status_code==422
