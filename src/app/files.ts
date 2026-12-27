/** 選ばれたファイルを、フォルダからのパスで引けるようにしたもの */
export type FileSet = Map<string, File>;

const SKIP = new Set(['node_modules', '.git']);

// @trace SPEC-OPEN-001 SPEC-OPEN-003
export function fromInput(files: Iterable<File>): FileSet {
  const set: FileSet = new Map();
  for (const file of files) {
    const path = file.webkitRelativePath || file.name;
    if (!path.split('/').some((part) => SKIP.has(part))) set.set(path, file);
  }
  return set;
}

// @trace SPEC-OPEN-002
export async function fromDrop(data: DataTransfer): Promise<FileSet> {
  // 項目は最初の await の後に消えるので、先にすべて取り出す
  const entries = [...data.items].flatMap((item) => item.webkitGetAsEntry() ?? []);
  const set: FileSet = new Map();
  const visit = async (entry: FileSystemEntry): Promise<void> => {
    if (SKIP.has(entry.name)) return;
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) =>
        (entry as FileSystemFileEntry).file(resolve, reject),
      );
      set.set(entry.fullPath.replace(/^\//, ''), file);
      return;
    }
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    // 1 回で返るのは一部なので、空になるまで読む
    for (;;) {
      const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
        reader.readEntries(resolve, reject),
      );
      if (batch.length === 0) break;
      await Promise.all(batch.map(visit));
    }
  };
  await Promise.all(entries.map(visit));
  return set;
}

// @trace SPEC-OPEN-001
export const markdownPaths = (files: FileSet): string[] =>
  [...files.keys()].filter((path) => /\.(md|markdown)$/i.test(path)).sort();
