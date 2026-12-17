import { defineConfig } from "wxt";

export default defineConfig({
  manifest: {
    name: "Waada Meet Capture",
    description: "Captures Google Meet live captions into Waada with a visible indicator.",
    permissions: ["storage", "activeTab"],
    host_permissions: ["https://meet.google.com/*", "http://localhost/*"],
  },
});
