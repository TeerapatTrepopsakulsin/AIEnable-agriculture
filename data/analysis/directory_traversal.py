import os
from collections import Counter

def summarize_directory(path, indent=0):
    files = []
    dirs = []
    ext_counter = Counter()

    try:
        for entry in os.listdir(path):
            full_path = os.path.join(path, entry)
            if os.path.isdir(full_path):
                dirs.append(full_path)
            else:
                files.append(full_path)
                _, ext = os.path.splitext(full_path)
                ext = ext.lower() if ext else "NO_EXT"
                ext_counter[ext] += 1
    except PermissionError:
        print(" " * indent + f"[Permission Denied] {path}")
        return

    # Print summary
    print(" "*indent + f"/{os.path.basename(path) or path}")
    print(" "*(indent+2) + f"Dirs: {len(dirs)}, Files: {len(files)}")

    if files:
        print(" "*(indent+2) + "File types:")
        for ext, count in ext_counter.most_common():
            print(" "*(indent+4) + f"{ext}: {count}")

        # Recursively summarize subdirectories
        for dir_path in sorted(dirs):
            summarize_directory(dir_path, indent + 4)


if __name__ == "__main__":
    summarize_directory("../../data", 2)
