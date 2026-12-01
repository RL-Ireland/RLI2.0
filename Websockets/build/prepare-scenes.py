import json
import os
import shutil
import sys
import tempfile
import zipfile


def prepare_scene_archive(archive_path, overlay_pages, output_path):
    overlay_pages = os.path.abspath(overlay_pages)
    if not os.path.isdir(overlay_pages):
        raise FileNotFoundError(f"Installed overlay pages folder not found: {overlay_pages}")

    with tempfile.TemporaryDirectory(prefix="rli-scenes-") as working_directory:
        extracted_directory = os.path.join(working_directory, "extracted")
        os.makedirs(extracted_directory)
        extraction_root = os.path.realpath(extracted_directory)

        with zipfile.ZipFile(archive_path, "r") as source_archive:
            for entry in source_archive.infolist():
                extracted_path = os.path.realpath(
                    os.path.join(extracted_directory, entry.filename)
                )
                if os.path.commonpath((extraction_root, extracted_path)) != extraction_root:
                    raise ValueError(f"Archive entry escapes extraction directory: {entry.filename}")
            source_archive.extractall(extracted_directory)

        collection_path = os.path.join(extracted_directory, "scene-collection.json")
        with open(collection_path, "r", encoding="utf-8") as collection_file:
            collection = json.load(collection_file)

        updated_count = 0
        missing_pages = []
        for source in collection.get("sources", []):
            if source.get("versioned_id") != "browser_source":
                continue

            settings = source.get("settings", {})
            if not settings.get("is_local_file"):
                continue

            original_path = settings.get("local_file", "")
            filename = os.path.basename(original_path.replace("\\", os.sep).replace("/", os.sep))
            if not filename:
                raise ValueError(f"Local browser source has no file path: {source.get('name', '<unnamed>')}")

            installed_path = os.path.join(overlay_pages, filename)
            if not os.path.isfile(installed_path):
                missing_pages.append(f"{source.get('name', '<unnamed>')}: {filename}")
                continue

            settings["local_file"] = installed_path
            updated_count += 1

        if missing_pages:
            raise FileNotFoundError(
                "Installed overlay files are missing for local browser sources: "
                + ", ".join(missing_pages)
            )
        if updated_count == 0:
            raise ValueError("No local browser source paths were found to update.")

        with open(collection_path, "w", encoding="utf-8") as collection_file:
            json.dump(collection, collection_file, ensure_ascii=False)

        with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as prepared_archive:
            for current_directory, _, filenames in os.walk(extracted_directory):
                for filename in filenames:
                    file_path = os.path.join(current_directory, filename)
                    archive_name = os.path.relpath(file_path, extracted_directory)
                    prepared_archive.write(file_path, archive_name)

    return updated_count


def main():
    if len(sys.argv) != 4:
        raise SystemExit(
            "Usage: prepare-scenes.py <scene-archive.zip> <overlay-pages-directory> <output.zip>"
        )

    updated_count = prepare_scene_archive(sys.argv[1], sys.argv[2], sys.argv[3])
    print(f"Updated {updated_count} local browser source path(s).")


if __name__ == "__main__":
    main()
