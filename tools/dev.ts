// Un solo comando de desarrollo: la API (Bun, con recarga) y el cliente (Vite, con HMR).
// Si cualquiera de los dos termina, se detiene el otro.
const procs = [
  ['bun', '--hot', 'server/index.ts'],
  ['bunx', '--bun', 'vite', '--host'],
].map((cmd) => Bun.spawn(cmd, { stdio: ['inherit', 'inherit', 'inherit'] }));

const stop = () => procs.forEach((proc) => proc.kill());
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

const code = await Promise.race(procs.map((proc) => proc.exited));
stop();
await Promise.all(procs.map((proc) => proc.exited));
process.exit(code);

export {};
