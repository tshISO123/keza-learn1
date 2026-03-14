// Fix: Commented out missing type definition to prevent build error
// /// <reference types="vite/client" />

declare module '*?worker' {
  class WebpackWorker extends Worker {
    constructor();
  }
  export default WebpackWorker;
}

declare module '*?worker&inline' {
  class WebpackWorker extends Worker {
    constructor();
  }
  export default WebpackWorker;
}
