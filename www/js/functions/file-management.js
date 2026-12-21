// This file is derived from files that were part of TTA2627_08v3_www.zip and other TTA2627 example files

// Copyright (C) 2023 Maider Huarte Arrayago
// Copyright (C) 2026 Erlantz Alonso Santamarina
// Copyright (C) 2026 Irati Zuazo Sixto


// ===================================================
// OROKORRA
// ===================================================

// Multimedia izena: {galderaId}_{hizkuntza}_{zer}.aac/.png
function P5_mediaPath(fileBase, ext) {
	return P5.questionId + "_" + P5.lang + "_" + fileBase + "." + ext;
}

// Sube un archivo multimedia local y devuelve su URL.
async function P5_uploadDraftMedia(media, activityId, questionId, lang, uploadedFiles) {
    if (!media || !media.__localMedia) {
        return media;
    }

    const cache = uploadedFiles._mediaCache || (uploadedFiles._mediaCache = new Map());
    const cacheKey = media.type === "image" ? media.file : media.path;

    if (cacheKey && cache.has(cacheKey)) {
        return cache.get(cacheKey);
    }

    let file;
    let extension;
    let contentType;

    if (media.type === "image") {
        file = media.file;

        if (!file) {
            throw new Error(t("error_image_file_missing"));
        }

        const originalName = media.name || "image.jpg";
        extension = originalName.includes(".")
            ? originalName.split(".").pop().toLowerCase()
            : "jpg";

        contentType = media.mimeType || file.type || "image/jpeg";

    } else if (media.type === "audio") {
        if (!media.path) {
            throw new Error(t("error_audio_file_missing"));
        }

        file = await P5_readLocalFileBlob(media.path);
        extension = "aac";
        contentType = file.type || "audio/aac";

    } else {
        throw new Error(t("error_file_missing"));
    }

    const safeQuestionId = questionId.replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileName =
        safeQuestionId + "_" + lang + "_" +
        Date.now() + "_" + Math.floor(Math.random() * 100000) +
        "." + extension;

    const storagePath = activityId + "/" + fileName;

    await uploadFile(
        "multimedia",
        storagePath,
        file,
        contentType
    );

    uploadedFiles.push(storagePath);

    const url = await getFileUrl("multimedia", storagePath);

    if (cacheKey) cache.set(cacheKey, url);

    return url;
}

// ===================================================
// AUDIOA
// ===================================================

// ---------- Audio grabaketa (berrerabilgarria) ----------
// Une berean grabazio bakarra egon daiteke martxan.
var activeRecorder = null;

function startAudioRecord($rec) {
    if (activeRecorder) {
        alert(t("active_rec"));
        return;
    }
    if (typeof audio === "undefined" || typeof audio.doStartRecord !== "function") {
        alert(t("audio_error"));
        return;
    }

    var started = false;
    try {
        // doStartRecord() true itzultzen du bakarrik grabaketa hasi bada
        started = audio.doStartRecord() === true;
    } catch (error) {
        console.error(t("error_start_recording"), error);
    }
    if (!started) return;

    activeRecorder = $rec;
    $rec.find(".rec-file-name").text("Grabatzen...");
    $rec.find(".rec-player").hide();
    setEnabled($rec.find(".btn-rec-start"), false);
    setEnabled($rec.find(".btn-rec-stop"), true);
}

//Grabaketa amaitzeko funtzioa, izen progamatikoarekin
function stopAudioRecord($rec) {
    if (!activeRecorder || activeRecorder[0] !== $rec[0]) return;

    var fileFullPath = appDirs.baseStorageAudio() + "recording_" + Date.now() + ".aac";

    audio.doStopRecord_E(
        fileFullPath,
        function() {
            activeRecorder = null;

            $rec.data("audioPath", fileFullPath);
            $rec.find(".rec-file-name").text(t("msg_recording_saved"));

            // No asignamos todavía el archivo local al reproductor.
            $rec.find(".rec-source").removeAttr("src");
            $rec.find(".rec-player").hide();

            setEnabled($rec.find(".btn-rec-stop"), false);
            setEnabled($rec.find(".btn-rec-start"), true);
        },
        function(error) {
            activeRecorder = null;
            console.error("Audio error:", error);
            alert(t("alert_audio_save_error"));
            $rec.find(".rec-file-name").text("");
            setEnabled($rec.find(".btn-rec-stop"), false);
            setEnabled($rec.find(".btn-rec-start"), true);
        }
    );
}

// Grabatutako fitxategi lokal bat Blob bihurtu (Supabase-ra igotzeko)
function P5_readLocalFileBlob(fileFullPath, mimeType) {

    return new Promise(function (resolve, reject) {

        window.resolveLocalFileSystemURL(
            fileFullPath,
            function (fileEntry) {

                fileEntry.file(
                    function (file) {

                        console.log("Archivo de audio:", {
                            name: file.name,
                            type: file.type,
                            size: file.size,
                            esBlobReal: file instanceof Blob
                        });

                        if (!file.size) {
                            reject(new Error(t("audio_empty")));
                            return;
                        }

                        const reader = new FileReader();

                        reader.onloadend = function () {
                            const buffer = reader.result;

                            if (reader.error || !buffer || !buffer.byteLength) {
                                reject(reader.error || new Error(t("audio_empty")));
                                return;
                            }

                            resolve(new Blob([buffer], {
                                type: mimeType || file.type || "audio/aac"
                            }));
                        };

                        reader.onerror = function () {
                            reject(reader.error);
                        };

                        reader.readAsArrayBuffer(file);
                    },
                    reject
                );
            },
            reject
        );
    });
}

// Grabagailu bat garbitu
// Existitzen den URLa erakutsi edo ezer ez

function P5_setRecorderSrc($rec, url) {
    const $player = $rec.find(".rec-player");
    const player = $player[0];

    $rec.removeData("audioPath");

    if (url) {
        $rec.find(".rec-file-name").text(t("alert_audio"));

        const $source = $rec.find(".rec-source");
        $source.attr("src", url);
        $source.removeAttr("type");

        player.pause();
        player.load();

        $player.show();
    } else {
        player.pause();
        $rec.find(".rec-file-name").text("");
        $rec.find(".rec-source").removeAttr("src");
        $player.hide();
    }

    setEnabled($rec.find(".btn-rec-start"), true);
    setEnabled($rec.find(".btn-rec-stop"), false);
}


// Grabaketa berria (.aac fitxategi lokala) Supabase-ra igo; bestela existitzen den URLa itzuli
async function P5_flushRecorder($rec, fileBase) {

    const localPath = $rec.data("audioPath");

    if (localPath) {

        const blob = await P5_readLocalFileBlob(localPath);

        // De momento conservamos AAC, pero usamos el MIME real
        // si el sistema lo proporciona.
        const mimeType = blob.type || "application/octet-stream";

        const path = P5_mediaPath(fileBase, "aac");

        console.log("Audio local:", localPath);
        console.log("Audio MIME:", mimeType);
        console.log("Audio tamaño:", blob.size);

        await updateMultimedia(
            P5.activityId,
            path,
            blob,
            mimeType
        );

        $rec.removeData("audioPath");
        $rec.find(".rec-file-name").text(path + " (Supabase-n)");

        return getMultimediaUrl(P5.activityId, path);
    }

    const src = $rec.find(".rec-source").attr("src");

    return (src && /^https?:/.test(src)) ? src : null;
}

//Audiorako zehazki egindako trigger-ak
$(document).on("vclick", ".btn-rec-start", function () {
    if ($(this).prop("disabled")) return;
    startAudioRecord($(this).closest(".audio-recorder"));
});
$(document).on("vclick", ".btn-rec-stop", function () {
    if ($(this).prop("disabled")) return;
    stopAudioRecord($(this).closest(".audio-recorder"));
});

// DBko enuntziatua audio-URL bat ote den begiratu, deskargatu ahal izateko
function P5_isAudioUrl(value) {
	return typeof value === "string" && /^https?:\/\//.test(value) &&
		/\.(mp3|m4a|mp4|wav|ogg|aac|webm)(\?.*)?$/i.test(value);
}

// ===================================================
// IRUDIAK
// ===================================================

// Aukeratutako irudia igo; bestela existitzen den URLa itzuli
async function P5_flushImageInput($input, fileBase) {

	const blob =
		$input[0] && $input[0].files && $input[0].files[0];

	if (blob) {

		const ext =
			blob.type.indexOf("png") >= 0 ? "png" : "jpg";

		const path =
			P5_mediaPath(fileBase, ext);

		await updateMultimedia(
			P5.activityId,
			path,
			blob,
			blob.type
		);

		$input.val("");

		return getMultimediaUrl(P5.activityId, path);
	}

	return $input.data("existingUrl") || null;
}

// cordova-ren plugin-aren dokumentazioan dioenez, WebView bidezko metodoa gomendatzen dute orain
// https://cordova.apache.org/docs/en/latest/reference/cordova-plugin-camera/

// Kameraren ebentua entzuten
document.addEventListener("deviceready", function () {

    document.getElementById("selfie").addEventListener(
        "change",
        async function (e) {

            const blob = e.target.files[0];
            if (!blob) return;

            const filename = `pfp.jpeg`;

            try {

                /* -------------------------
                 * 1. ROOT DIRECTORY
                 * ------------------------- */

                const rootDir = await new Promise((res, rej) =>
                    window.resolveLocalFileSystemURL(
                        appDirs.baseStorage(),
                        res,
                        rej
                    )
                );

                /* -------------------------
                 * 2. CREATE images/ IF NEEDED
                 * ------------------------- */

                const imagesDir = await new Promise((res, rej) =>
                    rootDir.getDirectory(
                        "images",
                        { create: true },
                        res,
                        rej
                    )
                );

                console.log(
                    "Images directory:",
                    imagesDir.toURL()
                );

                /* -------------------------
                 * 3. CREATE FILE
                 * ------------------------- */

                const fileEntry = await new Promise((res, rej) =>
                    imagesDir.getFile(
                        filename,
                        {
                            create: true,
                            exclusive: false
                        },
                        res,
                        rej
                    )
                );

                /* -------------------------
                 * 4. WRITE IMAGE
                 * ------------------------- */

                const writer = await new Promise((res, rej) =>
                    fileEntry.createWriter(res, rej)
                );

                await new Promise((res, rej) => {
                    writer.onwriteend = res;
                    writer.onerror = rej;
                    writer.write(blob);
                });

                console.log(
                    "Local image saved:",
                    fileEntry.toURL()
                );

                /* -------------------------
                 * 5. UPLOAD TO SUPABASE
                 * ------------------------- */

                const uploadResult =
                    await updateAvatar(
                        userSettings.sbuid,
                        "pfp.jpeg",
                        blob,
                        blob.type
                    );

                console.log(
                    "Supabase upload result:",
                    uploadResult
                );

                alert(t("Upload"));

                userSettings.pfp = "pfp.jpeg";

                await refreshProfilePages();

                /* -------------------------
                 * 6. RESET INPUT
                 * ------------------------- */

                document.getElementById("selfie").value = "";

            } catch (err) {

                console.error(
                    "Avatar processing error:",
                    err
                );

                alert(
                    t("alert_avatar_processing_error") +
                    "\n" +
                    (err?.message || err)
                );
                
                console.error(err);
            }
        }
    );
});
