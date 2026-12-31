"""Bilingual operation classification. Rebuild frozen features or use the packaged cache."""
from pathlib import Path
import hashlib, json, sys, csv
import numpy as np

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'results/final'
ENCODERS = {
    'mBERT': ('bert-base-multilingual-cased', '17016e764a76e30ed904bc251df4510f27b7f23f',
              '42d4a69e276e04bffeec2ec3830e9f43bf057f6f364c6481986dcc4705c46f30',
              'bf1b59b7b11c95f194f51708d918eea378e09d05f84c0e1656dc5180e8117088'),
    'XLM-R': ('xlm-roberta-base', '84bead0eb70f8445a827edba1736f9182c49aab6',
              'f8547220520c540258aef930319fa6304a40cdb43c5c859b5ce5a3ee03c92d74',
              '62c24cdc13d4c9952d63718d6c9fa4c287974249e16b7ade6d5a85e7bbb75626')
}
SPLITS = ('train','dev','en','roman_urdu','check')


def rows():
    data = []
    for split in SPLITS:
        for line in (ROOT/'data07'/f'{split}.jsonl').read_text(encoding='utf8').splitlines():
            chat = json.loads(line)
            history = []
            for turn in chat['turns']:
                ops = {e['op'] for e in turn['events']}
                assert len(ops) <= 1
                data.append(dict(split=split, family=chat['family_id'], chat=chat['chat_id'],
                                 turn=turn['turn_id'], text=turn['text'], y=next(iter(ops),'NONE'),
                                 names=list(chat['speakers'].values()), history=' '.join(history)))
                history.append(turn['text'])
    families = {k:{r['family'] for r in data if r['split']==k} for k in SPLITS}
    assert families['train'].isdisjoint(set.union(*(families[k] for k in SPLITS[1:])))
    assert families['dev'].isdisjoint(families['en'] | families['roman_urdu'])
    return data


def encode(key, folder):
    import onnxruntime as ort
    from tokenizers import Tokenizer
    from urllib.request import urlretrieve
    name, rev, sha, tok = ENCODERS[key]
    folder = Path(folder)/name
    folder.mkdir(exist_ok=True,parents=True)
    for local, remote, expected in [('model.onnx','onnx/model_quantized.onnx',sha),
                                      ('tokenizer.json','tokenizer.json',tok)]:
        path = folder/local
        if not path.exists():
            urlretrieve(f'https://huggingface.co/Xenova/{name}/resolve/{rev}/{remote}', path)
        if hashlib.sha256(path.read_bytes()).hexdigest()!=expected:
            raise ValueError(f'Unexpected digest for {path}')
    tokenizer = Tokenizer.from_file(str(folder/'tokenizer.json'))
    tokenizer.enable_padding(pad_id=1 if key=='XLM-R' else 0, pad_token='<pad>' if key=='XLM-R' else '[PAD]')
    tokenizer.enable_truncation(max_length=96)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 3
    # Read the last encoder block before the masked language modeling head.
    import onnx
    net=onnx.load(folder/'model.onnx')
    graph=net.graph
    i=next(i for i,n in enumerate(graph.node)
           if n.output[0].endswith('/layer.11/output/LayerNorm/Add_1_output_0'))
    name=graph.node[i].output[0]
    del graph.node[i+1:]
    del graph.output[:]
    graph.output.append(onnx.helper.make_tensor_value_info(name,onnx.TensorProto.FLOAT,['batch','length',768]))
    options.log_severity_level=3
    session = ort.InferenceSession(net.SerializeToString(), options, providers=['CPUExecutionProvider'])
    del graph,net
    phrases=[]
    data=rows()
    groups=[]
    for split in SPLITS:
        part=sorted({r['text'] for r in data if r['split']==split}-set(phrases),key=lambda t:(len(t),t))
        groups.extend(part[j:j+24] for j in range(0,len(part),24))
        phrases.extend(part)
    vec = []
    for batch_id,group in enumerate(groups):
        start=batch_id*24
        enc = tokenizer.encode_batch(group)
        batch = {'input_ids': np.array([x.ids for x in enc],np.int64),
                 'attention_mask': np.array([x.attention_mask for x in enc],np.int64),
                 'token_type_ids': np.array([x.type_ids for x in enc],np.int64)}
        h = session.run(None,{i.name:batch[i.name] for i in session.get_inputs()})[0]
        assert h.shape[-1]==768
        mask = batch['attention_mask'][:,:,None]
        v = (h*mask).sum(1)/mask.sum(1)
        vec.append(v.astype(np.float32))
        if start%240==0: print(key,start,len(phrases),flush=True)
    OUT.mkdir(exist_ok=True,parents=True)
    np.savez_compressed(OUT/(key+'.npz'), phrases=phrases, vec=np.vstack(vec).astype('float16'))


def run():
    from sklearn.preprocessing import StandardScaler
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import f1_score, accuracy_score, confusion_matrix
    from sklearn.feature_extraction.text import TfidfVectorizer
    import study07, engine
    data=rows()
    idx={s:np.array([r['split']==s for r in data]) for s in SPLITS}
    labels=np.array([r['y'] for r in data])
    names=sorted(set(labels))
    text=np.array([r['text'] for r in data])
    train=idx['train']
    predictions={}
    for k in ('Character TF-IDF',*ENCODERS):
        if k=='Character TF-IDF':
            tf=TfidfVectorizer(analyzer='char',ngram_range=(3,5),min_df=2,sublinear_tf=True)
            X=tf.fit(text[train]).transform(text)
        else:
            cache=np.load(OUT/(k+'.npz'),allow_pickle=False)
            table=dict(zip(cache['phrases'],cache['vec'].astype('float64')))
            X=np.vstack([table[t] for t in text])
            X=StandardScaler().fit(X[train]).transform(X)
        clf=LogisticRegression(C=1,max_iter=1200,random_state=42)
        predictions[k]=clf.fit(X[train],labels[train]).predict(X)
    base=[engine.predict(study07.WEIGHTS[0], r['text'],r['names'],r['history']) for r in data]
    predictions['PlanTrace']=np.array([k for k,p in base])
    conf=np.array([p[k] for k,p in base])
    ok=predictions['PlanTrace']==labels
    # Reliability of the first operation only. Development estimates with Laplace smoothing.
    bins=[]
    calibrated=np.zeros_like(conf)
    for a,b in zip([0,.6,.8,.9,.97],[.6,.8,.9,.97,1.01]):
        keep=(conf>=a)&(conf<b)
        mask=keep&idx['dev']
        n=int(mask.sum())
        right=int(ok[mask].sum())
        estimate=(right+1)/(n+2)
        calibrated[keep]=estimate if n>=10 else conf[keep]
        bins.append(dict(low=a,high=b,n=n,hit=right,estimate=estimate if n>=10 else None))
    results={}
    for s in SPLITS[1:]:
        m=idx[s]
        results[s]={k:dict(accuracy=float(accuracy_score(labels[m],v[m])),
                           f1=float(f1_score(labels[m],v[m],average='macro',labels=names,zero_division=0)),
                           matrix=confusion_matrix(labels[m],v[m],labels=names).tolist())
                    for k,v in predictions.items()}
    test=idx['en']|idx['roman_urdu']
    scores={k:float(np.mean((v[test]-ok[test])**2)) for k,v in [('raw',conf),('adjusted',calibrated)]}
    seen=set(text[train])
    summary=dict(labels=names, models=results, bins=bins, brier=scores,
                 counts={k:int(v.sum()) for k,v in idx.items()},
                 repeats=int(sum(t in seen for t in text[test])))
    with (OUT/'messages.csv').open('w',encoding='utf8',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(['split','chat','turn','gold',*predictions,'raw','adjusted'])
        for i,r in enumerate(data):
            if not train[i]:
                writer.writerow([r['split'],r['chat'],r['turn'],r['y'],*[v[i] for v in predictions.values()],
                                 round(conf[i],6),round(calibrated[i],6)])
    (OUT/'benchmark.json').write_text(json.dumps(summary,indent=2))
    return summary


if __name__=='__main__':
    if len(sys.argv)>1: encode(sys.argv[1],sys.argv[2])
    else: print(run()['brier'])
