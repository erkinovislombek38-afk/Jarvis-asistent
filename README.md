<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/37dc8d7d-263d-4796-8cc1-65526fde3700

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Build EXE on GitHub Actions

If you don't want to install Visual Studio Build Tools locally, you can use GitHub Actions to build a Windows installer for you.

1. Push this repository to GitHub (branch `main` or `master`).
2. The CI workflow `Build Windows EXE` will run and attempt to build an installer.
3. After the workflow completes, open the Actions run and download the `jarviz-windows-installer` artifact — it contains the EXE installer.
