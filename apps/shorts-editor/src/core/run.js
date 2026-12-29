const { spawn } = require('child_process');

// 외부 프로그램 실행. 실패하면 stderr 마지막 부분을 담아 에러를 던진다.
function run(cmd, args, { cwd } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd, windowsHide: true });
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) => {
      if (code === 0) resolve({ out, err });
      else reject(new Error(`${cmd.split(/[\\/]/).pop()} 실패 (code ${code}):\n${err.slice(-1500)}`));
    });
  });
}

module.exports = { run };
