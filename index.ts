import { registerRootComponent } from "expo";

import App from "./App";

if (__DEV__) {
  const defaultHandler = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    console.error("[Uncaught Error]", error?.message ?? error);
    if (error instanceof Error && error.stack) {
      console.error("[Stack Trace]\n", error.stack);
    }
    defaultHandler(error, isFatal);
  });
}

registerRootComponent(App);
