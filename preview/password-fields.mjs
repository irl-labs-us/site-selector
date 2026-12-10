import {createHash} from 'node:crypto';

// Enhance existing native inputs so password managers retain the same fields.
export const passwordFieldStyle='.password-field{display:flex;align-items:stretch;gap:.5rem;margin:.5rem 0 1rem}.password-field input{min-width:0;flex:1;margin:0}.password-field button{width:auto;min-width:4.5rem;min-height:44px;align-self:stretch;margin:0;padding:.6rem;background:transparent;color:inherit}.password-field button:focus-visible{outline:2px solid currentColor;outline-offset:2px}';
export const passwordFieldScript=`document.querySelectorAll('input[type="password"]').forEach(input=>{
 input.spellcheck=false;input.setAttribute('autocapitalize','none');
 const field=document.createElement('div');field.className='password-field';
 input.before(field);field.append(input);
 const button=document.createElement('button');button.type='button';button.textContent='Show';
 const label=input.labels?.[0]?.textContent||'password';
 button.setAttribute('aria-controls',input.id);button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Show '+label);
 button.addEventListener('click',()=>{const visible=input.type==='password';input.type=visible?'text':'password';button.textContent=visible?'Hide':'Show';button.setAttribute('aria-pressed',String(visible));button.setAttribute('aria-label',(visible?'Hide ':'Show ')+label);});
 field.append(button);
});`;
export const passwordFieldCsp="'sha256-"+createHash('sha256').update(passwordFieldScript).digest('base64')+"'";
export const passwordFieldEnhancement='<style>'+passwordFieldStyle+'</style><script>'+passwordFieldScript+'</script>';
