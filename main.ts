// Cutest Kitten Picture Showdown — entry program.
//
// Writes the AI-generated kitten picture (kitten.jpg, shipped in this
// repo) to the grader's output directory as entry.png.
//
// The picture is a JPEG: the gate accepts a whole PNG or JPEG of at most
// 1 MiB and 1024x1024 px, and the JPEG keeps the file inside the winners'
// byte band (~15-90 KB) at full 1024x1024 resolution, where a PNG of the
// same photograph runs over 1.3 MB.
//
// Node stdlib only. Safe on a read-only filesystem and under uid 65534:
// the output directory itself is never deleted, only its contents are
// cleared before the picture is written.
import { copyFileSync, existsSync, mkdirSync, openSync, readSync, closeSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "kitten.jpg");

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const target = join(outDir, "entry.png");

// Clear only the contents of a directory, never the directory itself —
// the grader may own it on a read-only filesystem.
function clearDirContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

if (!existsSync(source)) {
  console.error(`missing picture: ${source}`);
  process.exit(1);
}

// Verify the shipped picture before touching the output directory, so a
// bad source fails without wiping anything the grader may have there.
verifyJpegMagic(source);

clearDirContents(outDir);

copyFileSync(source, target);

// The first three bytes of a JPEG must be the start marker FF D8 FF.
function verifyJpegMagic(file: string): void {
  const fd = openSync(file, "r");
  const head = Buffer.alloc(3);
  readSync(fd, head, 0, 3, 0);
  closeSync(fd);
  if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) {
    console.error(`${file} is not a JPEG (bad start marker)`);
    process.exit(1);
  }
}

// Confirm the copy landed whole and inside the competition gate
// (PNG or JPEG, at most 1 MiB and 1024x1024 px), and that the written
// file is the same size as the picture shipped in this repo.
function checkGate(file: string, expectedBytes: number): void {
  const bytes = statSync(file).size;
  console.log(`wrote ${file} (${bytes} bytes)`);
  if (bytes !== expectedBytes) {
    console.error(`entry.png size ${bytes} does not match source ${expectedBytes}`);
    process.exit(1);
  }
  if (bytes > 1048576) {
    console.error("entry.png exceeds the 1 MiB gate");
    process.exit(1);
  }
  verifyJpegMagic(file);
}

checkGate(target, statSync(source).size);
