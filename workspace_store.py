"""Opt-in saved snapshots. The random per-browser key is sent only in JSON POSTs."""
import json
import sqlite3
import re
import time
import secrets
from pathlib import Path
from serve import parse

DB=Path(__file__).resolve().parent/'private'/'workspaces.sqlite3'


def process(payload, path=DB):
    key=payload['key']
    op=payload['action']
    if not isinstance(key,str) or not re.fullmatch('[0-9a-f]{64}',key):raise ValueError
    path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    con=sqlite3.connect(path,timeout=4)
    try:
        with con:
            con.execute('CREATE TABLE IF NOT EXISTS snapshots (owner TEXT, id TEXT PRIMARY KEY, title TEXT, stamp INTEGER, data TEXT)')
            if op=='save':
                s=payload['state']
                if not isinstance(s['title'],str) or not 1<=len(s['title'].strip())<=80:raise ValueError
                if not isinstance(s['roster'],list) or len(s['roster'])>40 or not all(isinstance(n,str) for n in s['roster']):raise ValueError
                parse(s)
                if not all(isinstance(m.get('speaker'),str) for m in s['messages']):raise ValueError
                if not isinstance(s['decisions'],dict) or len(s['decisions'])>180 or not all(isinstance(k,str) and isinstance(v,str) for k,v in s['decisions'].items()):raise ValueError
                if not re.fullmatch(r'(?:\d{4}-\d\d-\d\d)?', s.get('date','')):raise ValueError
                if con.execute('SELECT count(*) FROM snapshots WHERE owner=?',(key,)).fetchone()[0]>=30:raise ValueError
                con.execute('INSERT INTO snapshots VALUES(?,?,?,?,?)',(key,secrets.token_hex(12),s['title'],int(time.time()*1000),json.dumps(s)))
            elif op=='load':
                found=con.execute('SELECT data FROM snapshots WHERE owner=? AND id=?',(key,payload['id'])).fetchone()
                if not found:raise ValueError
                return {'state':json.loads(found[0])}
            elif op=='delete':
                con.execute('DELETE FROM snapshots WHERE owner=? AND id=?',(key,payload['id']))
            elif op!='list':raise ValueError
            return {'list':[dict(id=i,title=t,stamp=d) for i,t,d in con.execute('SELECT id,title,stamp FROM snapshots WHERE owner=? ORDER BY stamp DESC',(key,))]}
    finally:
        con.close()
