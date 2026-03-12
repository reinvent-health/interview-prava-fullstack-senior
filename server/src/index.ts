import { createApp } from "./app.js";
import { seed } from "./seed.js";
import { resetStore } from "./store.js";

const PORT = process.env.PORT || 3001;
const app = createApp();

resetStore();
seed();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
