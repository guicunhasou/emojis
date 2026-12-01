import { iniciarGamepad } from './gamepad.js';

iniciarGamepad(comando =>
  document.dispatchEvent(new CustomEvent('comando-arcade', { detail: comando }))
);
