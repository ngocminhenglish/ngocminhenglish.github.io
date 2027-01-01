window.nmReadPacket=async function(url,secret,part){
 const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey('raw',decode(secret),'AES-GCM',false,['decrypt']);
 const packet=await fetch(url,{cache:'no-cache'});if(!packet.ok)throw Error('Không tải được đề');
 const a=decode((await packet.json())[part]);
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},key,a.slice(12));
 return JSON.parse(new TextDecoder().decode(bytes));
};
