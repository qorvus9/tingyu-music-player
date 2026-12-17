'use strict';
const {Provider}=require('electron-updater/out/providers/Provider');
const {CancellationToken}=require('builder-util-runtime');
const fs=require('node:fs'),path=require('node:path');
const {readSignedRelease}=require('./update-policy.cjs');
const RELEASE_FEED='https://github.com/lizenglei12-boop/tingyu-music-player/releases/latest/download/';
class SignedReleaseProvider extends Provider {
 constructor(_options,_updater,runtime){super({...runtime,isUseMultipleRangeRequest:false});this.release=null;}
 async getLatestVersion(){
  const token=new CancellationToken(),timeout=setTimeout(()=>token.cancel(),15000);
  try {
   const url=new URL('release.json',RELEASE_FEED);url.searchParams.set('t',Date.now());
   const raw=await this.httpRequest(url,{'Cache-Control':'no-cache'},token);
   this.release=readSignedRelease(raw,fs.readFileSync(path.join(__dirname,'update-public-key.pem')));
   const r=this.release;
   return {version:r.version,releaseDate:r.releaseDate,releaseNotes:r.notes,path:r.file.name,sha512:r.file.sha512,files:[{url:r.file.name,sha512:r.file.sha512,size:r.file.size}]};
  } finally {clearTimeout(timeout);}
 }
 resolveFiles(info){
  const file=this.release?.file;
  if(!file||info.version!==this.release.version||info.files?.length!==1||info.files[0].url!==file.name||info.files[0].sha512!==file.sha512)throw new Error('更新文件与签名不一致');
  return [{url:new URL(file.name,RELEASE_FEED),info:{url:file.name,sha512:file.sha512,size:file.size}}];
 }
}
module.exports={SignedReleaseProvider,RELEASE_FEED};
