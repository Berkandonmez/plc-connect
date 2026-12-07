# PLC Connect

A React and TypeScript app that simulates a PLC at `192.168.1.166`. The simulation runs in the browser and works without industrial hardware, a backend, an account, or environment variables.

## Run on another computer

1. Install Node.js 24 with npm. Open a terminal and run `node --version` and `npm --version` to confirm both are available.
2. On this GitHub repository, select **Code → Download ZIP**. Extract the archive and open a terminal in the extracted folder containing `package.json` and `package-lock.json`.
3. Run `npm ci` to install the dependencies listed in the lockfile. Internet access is required for the initial download.
4. Run `npm run dev`. Keep the terminal open while using the app.
5. Open the **Local** URL printed by Vite, usually `http://localhost:5173`. Press Ctrl+C in the terminal when finished.

On Windows PowerShell, if npm scripts are blocked by the execution policy, use `npm.cmd ci` and `npm.cmd run dev`.

## Try the connection

| Action | Expected result |
| --- | --- |
| Enter `192.168.1.166` and select **Connect** or press Enter. | The indicator changes from Connecting to Online. |
| Select **Disconnect**, enter `192.168.1.20`, and connect again. | A connection error identifies the attempted address. |
| Enter `192.168.1.999` or leave the field empty. | A validation message explains the problem. |

## Packaging inspection demo

While online, the demo inspects one package every two seconds. Every fifth package has a simulated print defect. The panel shows inspected, accepted and rejected counts. **Simulate connection loss** freezes the last reading and its timestamp. **Retry** reconnects to the same PLC and resumes counting. The recent attempts list keeps the last five connection attempts during the current page session.

## Project checks

- `npm run lint` checks the source.
- `npm run build` runs TypeScript checks and creates a production build in `dist/`.
- `npm run preview` serves that build locally. Open the URL printed in the terminal.
