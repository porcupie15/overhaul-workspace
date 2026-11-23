import {thaiText} from './thai.mjs';

// An application dialog cannot be suppressed like repeated browser confirm prompts.
export function confirmDelete(message,{expectedName='',actionLabel='Delete',heading='Confirm deletion'}={}){
 if(document.querySelector('dialog.confirm-delete'))return Promise.resolve(false);
 const text=s=>document.documentElement.lang==='th'?thaiText(s):s;
 return new Promise(resolve=>{
  const previous=document.activeElement,dialog=document.createElement('dialog');dialog.className='confirm-delete';dialog.setAttribute('aria-labelledby','confirm-delete-title');
  const title=document.createElement('h2');title.id='confirm-delete-title';title.textContent=text(heading);
  const detail=document.createElement('p');detail.textContent=text(message);
  const buttons=document.createElement('div');buttons.className='form-footer';
  const cancel=document.createElement('button');cancel.type='button';cancel.className='button secondary';cancel.textContent=text('Cancel');
  const submit=document.createElement('button');submit.type='button';submit.className='button danger';submit.textContent=text(actionLabel);
  let settled=false;const finish=value=>{if(settled)return;settled=true;dialog.close();dialog.remove();if(previous?.isConnected)previous.focus();resolve(value);};
  cancel.addEventListener('click',()=>finish(false));submit.addEventListener('click',()=>finish(true));dialog.addEventListener('cancel',event=>{event.preventDefault();finish(false);});dialog.addEventListener('close',()=>finish(false));
  dialog.append(title,detail);
  if(expectedName){const label=document.createElement('label');label.className='field';label.textContent=text('Type the name to confirm');const name=document.createElement('strong');name.textContent=expectedName;name.dataset.noTranslate='';const input=document.createElement('input');input.autocomplete='off';input.setAttribute('aria-label',text('Type the name to confirm'));submit.disabled=true;input.addEventListener('input',()=>{submit.disabled=input.value!==expectedName;});label.append(name,input);dialog.append(label);}
  buttons.append(cancel,submit);dialog.append(buttons);document.body.append(dialog);dialog.showModal();cancel.focus();
 });
}
