(()=>{
 const client=supabase.createClient('https://nkvwvfgpktinffcclqwk.supabase.co','sb_publishable_zT7hVO5ZB9sAuZYV87gvDg_TGtZUvP-',{auth:{detectSessionInUrl:false,storageKey:key+'-auth'}})
 const button=$('#cloud'), stateKey=key+'-cloud'
 let state=JSON.parse(localStorage.getItem(stateKey)||'{}'),busy=false,again=false,conflict=null,connected=false
 const status=(msg,warn=false)=>{button.textContent=msg;button.dataset.alert=warn}
 const persist=()=>localStorage.setItem(stateKey,JSON.stringify(state))
 function setLocal(data,revision){
   localStorage.setItem(key,JSON.stringify(data))
   db=data;state={revision,dirty:false};persist();render()
 }
 function showConflict(){
   modal('Choose a ledger','<p>Both copies contain changes. Keep one ledger for all devices. Download the other copy first if you need it.</p><button type="button" id="localFile">Download device copy</button><button type="button" id="remoteFile">Download cloud copy</button><button type="button" id="pull">Keep cloud copy</button><button class="primary">Keep device copy</button>',()=>{
    if(!confirm('Replace the cloud ledger with this device’s copy?'))return
    state={revision:conflict.revision,dirty:true};persist();conflict=null;dialog.close();sync()
   })
   $('#localFile').onclick=()=>download('device.json',JSON.stringify(db))
   $('#remoteFile').onclick=()=>download('cloud.json',JSON.stringify(conflict.ledger))
   $('#pull').onclick=()=>{
    if(!confirm('Replace this device’s ledger with the cloud copy?'))return
    setLocal(conflict.ledger,conflict.revision);conflict=null;dialog.close();sync()
   }
 }
 const signin=$('#signin'),feedback=$('#feedback'),submit=signin.querySelector('.primary')
 let granted=false
 function lock(message=''){
   granted=false
   document.body.classList.add('locked')
   $('#view').replaceChildren()
   if(dialog.open)dialog.close()
   feedback.textContent=message
   submit.disabled=false
 }
 function unlock(){
   if(granted)return
   granted=true
   signin.reset()
   document.body.classList.remove('locked')
   render()
 }
 signin.onsubmit=async e=>{
   e.preventDefault()
   submit.disabled=true
   feedback.textContent='Signing in…'
   try{
     const {error}=await client.auth.signInWithPassword({email:signin.elements.email.value.trim(),password:signin.elements.password.value})
     signin.elements.password.value=''
     if(error)return lock('Sign-in failed. Check your details or sign in by email.')
     await sync()
   }catch{lock('Unable to connect. Check your connection and try again.')}
 }
 $('#emailLogin').onclick=()=>login(signin.elements.email.value)
 client.auth.onAuthStateChange(event=>{
   if(event==='SIGNED_OUT'){connected=false;conflict=null;lock()}
 })
 function password(){
  modal('Change password','<label>New password<input type="password" name="password" minlength="8" required autocomplete="new-password"></label><label>Confirm password<input type="password" name="repeat" minlength="8" required autocomplete="new-password"></label><button class="primary">Save password</button><small id="pwStatus" role="status"></small>',async v=>{
    const note=$('#pwStatus')
    if(v.password!==v.repeat){note.textContent='The passwords do not match.';return}
    const {error}=await client.auth.updateUser({password:v.password})
    if(error){note.textContent=error.message;return}
    form.reset();dialog.close();alert('Password updated.')
  })
 }
 async function sync(){
   if(busy){again=true;return}
   if(conflict){status('Choose a ledger',true);return}
   busy=true
   try{
    const {data:{session}}=await client.auth.getSession()
    connected=!!session
    if(!session){if(granted)lock();submit.disabled=false;return}
    status('Syncing…')
    const {data:owner,error:access}=await client.rpc('penny_access')
    if(access)throw access
    if(!owner){await client.auth.signOut({scope:'local'});lock('This account cannot access Penny.');return}
    if(!connected)return
    unlock()
    const table=()=>client.from('penny_ledger')
    const {data:remote,error}=await table().select('revision,ledger').maybeSingle()
    if(error)throw error
    if(dialog.open){status('Sync after closing');return}
    if(remote&&remote.revision!==state.revision){
      if(!db.demo&&(state.dirty||!state.revision)&&(db.items.length||Object.keys(db.limits).length||state.revision)){
       conflict=remote;status('Choose a ledger',true);showConflict();return
      }
      setLocal(remote.ledger,remote.revision)
    }else if(!db.demo&&(!remote||state.dirty)){
      const revision=crypto.randomUUID(),snapshot=JSON.stringify(db)
      const row={ledger:JSON.parse(snapshot),revision}
      const write=remote?table().update(row).eq('revision',remote.revision):table().insert(row)
      const result=await write.select('revision').maybeSingle()
      if(result.error)throw result.error
      if(!result.data){again=true;return}
      state={revision,dirty:snapshot!==JSON.stringify(db)};persist()
      if(state.dirty)again=true
    }
    status(db.demo?'Cloud connected · Samples excluded':'Cloud synced')
   }catch(e){if(!granted)lock('Connect to the internet to verify access.');status(navigator.onLine?'Sync failed · Retry':'Offline · Saved locally',true)}
   finally{busy=false;if(again){again=false;setTimeout(sync,100)}}
 }
 window.pennyChanged=()=>{state.dirty=true;persist();sync()}
 function login(email=''){
   modal('Personal cloud','<p>Use your authorized email. Signing in syncs your saved ledger across devices. Samples stay local.</p><label>Email<input required type="email" autocomplete="email" name="email" value="'+esc(email)+'"></label><button class="primary">Send sign-in email</button><small id="cloudMessage"></small>',async v=>{
    const submit=form.querySelector('.primary');submit.disabled=true
    const {error}=await client.auth.signInWithOtp({email:v.email.trim(),options:{shouldCreateUser:false}})
    if(!submit.isConnected||!dialog.open)return
    submit.disabled=false
    if(error){$('#cloudMessage').textContent=error.message;return}
    verify(v.email.trim())
   })
 }
 function verify(email){
   modal('Check your email','<p>Copy the link address from the Supabase email without opening it. Paste it below, or enter the numeric code if provided. Never share it with anyone.</p><label>Sign-in link or code<input type="password" name="token" required autocomplete="one-time-code"></label><button class="primary">Verify and sync</button><small id="cloudMessage"></small>',async v=>{
    const submit=form.querySelector('.primary');submit.disabled=true
    try{
      const token=v.token.trim()
      let params={type:'email',email,token}
      if(!/^\d+$/.test(token)){
       const url=new URL(token),hash=url.searchParams.get('token')
       if(url.origin!==new URL(client.supabaseUrl).origin||!hash)throw Error('Copy the original Supabase sign-in link.')
       params={type:'email',token_hash:hash}
      }
      const {error}=await client.auth.verifyOtp(params)
      if(error)throw error
      dialog.close();sync()
    }catch(e){if(submit.isConnected)$('#cloudMessage').textContent=e.message}
    finally{submit.disabled=false}
   })
 }
 button.onclick=()=>{
   if(conflict)return showConflict()
   if(!connected)return login()
   modal('Personal cloud','<p>Changes sync automatically while online. Signing out keeps a local copy on this device.</p><button class="primary">Sync now</button><button type="button" id="logout">Sign out</button><button type="button" id="change">Change password</button>',()=>{dialog.close();sync()})
   $('#change').onclick=password
   $('#logout').onclick=async()=>{await client.auth.signOut({scope:'local'});dialog.close();sync()}
 }
 dialog.addEventListener('close',()=>{if(granted&&!conflict)sync()})
 window.addEventListener('online',sync)
 window.addEventListener('focus',()=>{if(granted&&!dialog.open)sync()})
 window.addEventListener('storage',e=>{if(e.key===key&&!dialog.open)location.reload()})
 setInterval(()=>{if(connected&&!document.hidden&&!dialog.open)sync()},60000)
 sync()
})()
