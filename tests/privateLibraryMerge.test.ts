import { describe, it, expect } from 'vitest';
import { mergeLibraryValue } from '../src/renderer/services/privateLibraryMerge';
const array=(key:string,b:any[],l:any[],r:any[])=>JSON.parse(mergeLibraryValue(key,JSON.stringify(b),JSON.stringify(l),JSON.stringify(r))!);
describe('account library merge',()=>{
 it('keeps simultaneous likes from both devices',()=>expect(array('favoriteList',[1],[1,2],[1,3])).toEqual([2,1,3]));
 it('keeps a local unlike while retaining a remote new like',()=>expect(array('favoriteList',[1,2],[2],[1,2,3])).toEqual([2,3]));
 it('does not resurrect a remote deletion when local copy is unchanged',()=>expect(array('favoriteList',[1,2],[1,2],[2,3])).toEqual([2,3]));
 it('limits recent search results and de-duplicates words',()=>{const r=array('searchHistory',[],[{keyword:'new',type:1}],Array.from({length:25},(_,i)=>({keyword:i?'word'+i:'new',type:1})));expect(r).toHaveLength(20);expect(r[0].keyword).toBe('new');expect(r.filter((x:any)=>x.keyword==='new')).toHaveLength(1);});
 it('imports anonymous records by union without deleting existing account records',()=>expect(JSON.parse(mergeLibraryValue('favoriteList',null,'[1,2]','[3]')!)).toEqual([1,2,3]));
 it('merges playback history by song identity within each section',()=>{const r=JSON.parse(mergeLibraryValue('play-history-store','{"musicHistory":[]}',JSON.stringify({musicHistory:[{id:1,source:'netease'}]}),JSON.stringify({musicHistory:[{id:2,source:'netease'}]}))!);expect(r.musicHistory.map((x:any)=>x.id)).toEqual([1,2]);});
});
