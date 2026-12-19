import { migrate } from "./migrate";
import { seed } from "./seed";

async function setup() {
  try {
    await migrate();
    await seed();
    console.log("Setup completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Setup failed:", error);
    process.exit(1);
  }
}

setup();
