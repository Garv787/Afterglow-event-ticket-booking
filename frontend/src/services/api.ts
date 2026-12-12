const API = '/api';
export function token(){ return localStorage.getItem('afterglow_token') || ''; }
export async function api<T=any>(path:string, options:RequestInit={}) : Promise<T> {
 const headers:Record<string,string>={'Content-Type':'application/json',...(options.headers as Record<string,string>||{})};
 if(token()) headers.Authorization=`Bearer ${token()}`;
 let response:Response;
 try { response=await fetch(`${API}${path}`,{...options,headers}); }
 catch(error){ console.error('Network/API connection error',error); throw new Error('Unable to connect to the server. Check your connection and try again.'); }
 const data=await response.json().catch(()=>({message:'The server returned an invalid response'}));
 if(!response.ok){console.error('API request failed',{path,status:response.status,message:data.message});throw new Error(data.message||`Request failed (${response.status})`);}
 return data as T;
}
export function saveSession(data:any){localStorage.setItem('afterglow_token',data.token);localStorage.setItem('afterglow_user',JSON.stringify(data.user));}
export function currentUser(){try{return JSON.parse(localStorage.getItem('afterglow_user')||'null')}catch{return null}}
export function logout(){localStorage.removeItem('afterglow_token');localStorage.removeItem('afterglow_user');}
