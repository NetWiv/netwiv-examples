import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
function Editor() {
  const [focus,setFocus] = useState(false);
  return <>
    <input id="title" maxLength={100} />
    <textarea id="body" maxLength={15890} spellCheck={false} />
    <button aria-pressed={focus} onClick={() => setFocus(!focus)}>React · <span className="focus-label"></span></button>
  </>;
}
createRoot(document.getElementById('editor')).render(<Editor />);
