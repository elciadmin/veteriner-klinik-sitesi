// Notify the desktop only after the existing identity widget completes logout.
// No credential, role or user record is transferred.
(function(){function bind(){if(window.netlifyIdentity)window.netlifyIdentity.on('logout',()=>document.dispatchEvent(new Event('elci-editor-logout')))}if(document.readyState==='complete')bind();else window.addEventListener('load',bind,{once:true})})();
