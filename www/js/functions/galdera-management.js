//Galderak kudeatzeko funtzioak
//Ariketa baten barruko galderak erakusten ditu, erabiltzailearen hizkuntzarako soilik.
//Galdera bakoitzerako zerrenda baten botoi bat sortzen du, galdera eraldatzeko konektatuta.

// ---------- Ariketa formularioa (P5) ----------
function updateExerciseForm(type) {
    var answer = $("#answer-type-select").val();

    $("#exercise-options").toggle(type !== "");

    $("#galdera-block").toggle(type === "multiple-choice");

    // Multiple choice
    $("#answer-type-container").toggle(type === "multiple-choice");
    $("#answers-block").toggle(type === "multiple-choice");
    $("#answers-block .answer-text").toggle(answer === "text");
    $("#answers-block .answer-audio").toggle(answer === "audio");
    $("#answers-block .answer-image").toggle(answer === "image");

    // Beste motak
    $("#soup-block").toggle(type === "soup");
    $("#join-block").toggle(type === "join");
    $("#classify-block").toggle(type === "classify");

    if (type === "multiple-choice") updateAnswerButtons();
}

function P5_setSelect(sel, value) {
    const $s = $(sel).val(value);
    try { $s.selectmenu("refresh"); } catch (e) {}
}

function updateGalderaForm() {
    const t = $("#galdera-type-select").val();

    $("#galdera-audio-wrap").toggle(t === "audio");
    $("#galdera-image-wrap").toggle(t === "image");

    // Los botones de grabación solo aparecen para audio
    P5_setRecorderVisibility(
        $("#galdera-audio-recorder"),
        t === "audio"
    );
}

async function refreshGalderak() {
    await P5_discardUnsavedQuestion();
    
    const activityId = userSettings.selectedActivity;
    const $block = $("#question-list-block");


    $block.empty();

    // Argitaratzeko botoia zirriborro lokaletan soilik erakutsi
    const isDraft = !!(
        activityId &&
        activityId.startsWith("LOCAL_") &&
        P5_DRAFT &&
        P5_DRAFT.activityId === activityId
    );

    $("#publish-wrap").toggle(isDraft);

    if (!activityId) {
        console.log(t("msg_no_activity_selected"));
        return;
    }

    const lang = userSettings.hizkuntza || "eu";
    let questions = [];
    let activityName = "";

    try {
        // CASO 1: actividad todavía en borrador local
        if (
            activityId.startsWith("LOCAL_") &&
            P5_DRAFT &&
            P5_DRAFT.activityId === activityId
        ) {
            activityName = P5_DRAFT.izena || "";

            questions = Object.keys(P5_DRAFT.galderak || {})
                .map(id => ({
                    id: id,
                    versions: P5_DRAFT.galderak[id] || {}
                }));
        }

        // CASO 2: actividad publicada: recuperar desde Firebase
        else {
            const activity = await getAriketaDB_P(activityId);

            if (!activity) {
                console.log(t("msg_activity_not_found_firebase"), activityId);
            
                $block.append(
                    $("<p>").text(t("msg_exercise_not_found"))
                );
                return;
            }
            activityName = activity.izena || activityId;
            questions = await getGalderakDB_P(activityId);
        }

        $("#activity-title").val(activityName);

        if (!questions || questions.length === 0) {
            $block.append(
                $("<p>").text(t("no_quest"))
            );
            return;
        }

        for (const q of questions) {
            const questionData = q.versions
                ? q.versions[lang]
                : null;

            let statement = "Pregunta sin completar";

            if (questionData) {
                if (typeof questionData.enuntziatua === "string") {
                    statement = questionData.enuntziatua || "Pregunta sin completar";
                } else if (P5_hasStatement(questionData.enuntziatua)) {
                    statement = "Audio";
                }
            }

            const $link = $("<a>")
                .attr("href", "#page-t-4")
                .addClass("ui-btn ui-mini ui-btn-block ui-corner-all")
                .attr("data-transition", "slidefade")
                .text(q.id + " - " + statement);

            $link.on("vclick", function() {
                userSettings.selectedQuestion = q.id;

                if (
                    activityId.startsWith("LOCAL_") &&
                    P5_DRAFT &&
                    P5_DRAFT.activityId === activityId
                ) {
                    P5_DRAFT.currentQuestionId = q.id;
                }

                saveSession();
            });

            $block.append($link);
        }

        $block.enhanceWithin();

    } catch (error) {
        console.error("Error al cargar las preguntas:", error);
        $block.append(
            $("<p>").text("error_quest")
        );
    }
}

// ---------- DB-tik FORMULARIORA ----------

async function refreshGalderaEditor() {

    P5.activityId = userSettings.selectedActivity;
    P5.questionId = userSettings.selectedQuestion;
    P5.lang = userSettings.hizkuntza || "eu";

    if (!P5.activityId || !P5.questionId) {
        console.log("P5: no hay pregunta seleccionada");
        return;
    }

    const isDraft =
        P5.activityId.startsWith("LOCAL_") &&
        P5_DRAFT &&
        P5_DRAFT.activityId === P5.activityId;

    try {

        let activity;
        let questionVersions;

        if (isDraft) {

            // Actividad local: recuperar desde P5_DRAFT
            activity = {
                mota: P5_DRAFT.mota || "mp"
            };

            questionVersions =
                P5_DRAFT.galderak[P5.questionId];

        } else {

            // Actividad publicada: recuperar desde Firebase
            activity = await getAriketaDB_P(P5.activityId);

            if (!activity) {
                throw new Error(t("FB_error"));
            }

            questionVersions = await getGalderaDB_P(
                P5.activityId,
                P5.questionId
            );
        }

        // Comprobar que existe la pregunta
        if (
            !questionVersions ||
            Object.keys(questionVersions).length === 0
        ) {
            throw new Error(
                t("error_question_not_found").replace(
                    "{questionId}",
                    P5.questionId
                )
            );
        }

        P5.versions = questionVersions;

        const lang = P5.lang;
        const v = P5.versions[lang] || {};

        const mota = activity.mota || v.mota || "mp";

        // Actualizar formulario según el tipo de actividad
        updateExerciseForm(P5_MOTA_TO_UI[mota]);

        // --------------------------------
        // ENUNCIADO
        // --------------------------------

                // Galdera berria bada (enuntziaturik ez), ariketako beste galderen
        // enuntziatua heredatzen da.
        let statementValue = v.enuntziatua;

        if (!P5_hasStatement(statementValue)) {
            const shared = await P5_getSharedStatement(isDraft, lang);

            if (shared) {
                statementValue = shared;
            }
        }

         // Enuntziatua: testua bakarrik (audio zaharrak ez dira erakusten)
         $("#enuntziatua").val(
            (typeof statementValue === "string" && !P5_isAudioUrl(statementValue))
                ? statementValue
                : ""
        );

        // --------------------------------
        // CONTENIDO DE LA PREGUNTA
        // --------------------------------

        const g = (v.galdera && typeof v.galdera === "object") ? v.galdera : {};

        const gAudio = g.audioa || g.edukia;

        const gIsLocalAudio =
            gAudio &&
            typeof gAudio === "object" &&
            gAudio.__localMedia &&
            gAudio.type === "audio";

        const gIsAudio =
            !!gIsLocalAudio || P5_isAudioUrl(gAudio);

            const gIsImage =
            !gIsAudio && g.formatua === "irudia";

        P5_setSelect(
            "#galdera-type-select",
            gIsImage ? "image" : "audio"
        );

        if (gIsLocalAudio) {

            $("#galdera-audio-recorder")
                .data("audioPath", gAudio.path);

        } else {

            P5_setRecorderSrc(
                $("#galdera-audio-recorder"),
                gIsAudio ? gAudio : null
            );
        }

        // --------------------------------
        // IMAGEN
        // --------------------------------

        const imageValue = g.irudia || null;

        $("#galdera-irudia")
            .val("")
            .data("existingUrl", imageValue);

        if (imageValue && typeof imageValue === "string") {

            $("#galdera-irudia-preview")
                .attr("src", imageValue)
                .show();

        } else {

            $("#galdera-irudia-preview")
                .attr("src", "")
                .hide();
        }

        updateGalderaForm();

        // --------------------------------
        // RESPUESTAS
        // --------------------------------

        let answers = v.erantzunak || [];

        if (!Array.isArray(answers)) {
            answers = [answers];
        }

        if (mota === "mp") {

            P5_fillMp(answers);

        } else if (mota === "lz") {

            P5_fillSoup(answers);

        } else if (mota === "lt") {

            P5_fillJoin(g, answers);

        } else if (mota === "ah") {

            P5_fillClassify(g, answers);
        }

        console.log(
            "Pregunta cargada:",
            P5.activityId,
            P5.questionId,
            P5.lang,
            isDraft ? "borrador local" : "Firebase"
        );

    } catch (error) {

        console.error(
            t("error_loading_question"),
            error
        );

        alert(
            t("alert_loading_question_error") +
            "\n" +
            error.message
        );

        return false;
    }

    return true;
}

// Ariketa honetako beste galderen enuntziatua (hizkuntza berekoa) itzultzen du.
// Berrienetik hasita bilatzen da; ezer ez badago, null.
async function P5_getSharedStatement(isDraft, lang) {

    let questions;

    if (isDraft) {
        questions = Object.keys(P5_DRAFT.galderak || {}).map(function (id) {
            return { id: id, versions: P5_DRAFT.galderak[id] || {} };
        });
    } else {
        questions = await getGalderakDB_P(P5.activityId);
    }

    questions = questions
        .filter(function (q) { return q.id !== P5.questionId; })
        .reverse();

    for (const q of questions) {
        const version = q.versions && q.versions[lang];

        if (version && P5_hasStatement(version.enuntziatua)) {
            return version.enuntziatua;
        }
    }

    return null;
}

// GALDERA LOKALAK KUDEATZEN

function P5_createDraft(izena, mota) {
    P5_DRAFT = {
        activityId: "LOCAL_" + Date.now(),
        izena: izena || t("default_new_activity"),
        mota: mota || "mp",
        galderak: {},
        currentQuestionId: null,
        createdAt: new Date().toISOString()
    };

    P5.activityId = P5_DRAFT.activityId;
    P5.questionId = null;
    P5.versions = {};

    return P5_DRAFT.activityId;
}

// Gorde gabeko galdera berria: atzera egiten bada, hutsik badago ezabatzen da
var P5_NEW = null;   // { activityId, questionId, isDraft }

function P5_isEmptyQuestion(versions) {
    return Object.keys(versions || {}).every(function (lang) {
        const v = versions[lang];
        return !v || (
            !P5_hasStatement(v.enuntziatua) &&
            (!Array.isArray(v.erantzunak) || v.erantzunak.length === 0)
        );
    });
}

async function P5_discardUnsavedQuestion() {

    if (!P5_NEW) return false;

    const pending = P5_NEW;
    P5_NEW = null;

    let removed = false;

    try {
        if (pending.isDraft) {
            const versions =
                P5_DRAFT && P5_DRAFT.activityId === pending.activityId
                    ? P5_DRAFT.galderak[pending.questionId]
                    : null;

            if (versions && P5_isEmptyQuestion(versions)) {
                delete P5_DRAFT.galderak[pending.questionId];

                if (P5_DRAFT.currentQuestionId === pending.questionId) {
                    P5_DRAFT.currentQuestionId = null;
                }
                removed = true;
            }
        } else {
            const versions = await getGalderaDB_P(
                pending.activityId,
                pending.questionId
            );

            if (Object.keys(versions).length && P5_isEmptyQuestion(versions)) {
                await deleteGalderaDB_P(pending.activityId, pending.questionId);
                removed = true;
            }
        }
    } catch (error) {
        console.error("No se pudo descartar la galdera vacía:", error);
    }

    if (removed) {
        if (userSettings.selectedQuestion === pending.questionId) {
            userSettings.selectedQuestion = null;
        }
        if (P5.questionId === pending.questionId) {
            P5.questionId = null;
            P5.versions = {};
        }
        saveSession();
    }

    return removed;
}


function P5_newLocalQuestionId() {
    const ids = Object.keys(P5_DRAFT.galderak);
    const numbers = ids.map(id => {
        const m = id.match(/^g(\d+)/i);
        return m ? parseInt(m[1], 10) : 0;
    });
    const nextNumber = numbers.length ? Math.max(...numbers) + 1 : 1;

    const now = new Date();
    const pad = n => String(n).padStart(2, "0");
    const timestamp =
        now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + "-" +
        pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());

    const questionId = "g" + pad(nextNumber) + "-" + timestamp;
    const lang = userSettings.hizkuntza || "eu";

    P5_DRAFT.galderak[questionId] = { [lang]: null };
    return questionId;
}

function P5_createLocalQuestion() {
    const questionId = P5_newLocalQuestionId();
    const lang = userSettings.hizkuntza || "eu";

    P5_DRAFT.currentQuestionId = questionId;
    P5.activityId = P5_DRAFT.activityId;
    P5.questionId = questionId;
    P5.lang = lang;
    P5.versions = {};

    return questionId;
}

// --- Multiple choice (mp) ---
function P5_fillMp(answers) {

	const $rows = $("#answers-block .answer-row");

	$rows.addClass("is-active").show();
	$rows.find("input[type=radio]").prop("checked", false);
	$rows.find(".answer-text input").val("");
	$rows.find("input[type=file]").val("").removeData("existingUrl");
	$rows.find(".audio-recorder").each(function () {
		P5_setRecorderSrc($(this), null);
	});

	answers.slice(0, MAX_ANSWERS).forEach(function (a, i) {

		const $row = $rows.eq(i);

		if (a.formatua === "testua") {
			$row.find(".answer-text input").val(a.edukia || "");
		}
		else if (a.formatua === "audioa" && a.audioa) {
			P5_setRecorderSrc($row.find(".audio-recorder"), a.audioa);
		}

        console.log(a);

        if (a.irudia) {

            $row.find("input[type=file]")
                .data("existingUrl", a.irudia);
        
            $row.find(".answer-image-preview")
                .attr("src", a.irudia)
                .show();
        
        }
        else {
        
            $row.find(".answer-image-preview")
                .attr("src", "")
                .hide();
        
        }

		if (a.zuzena) {
			$row.find("input[type=radio]").prop("checked", true);
		}
	});

	// gutxienez MIN_ANSWERS ikusgai
	const n = Math.min(Math.max(answers.length, MIN_ANSWERS), MAX_ANSWERS);
	$rows.slice(n).removeClass("is-active").hide();

	// erantzun-mota lehenengo erantzunaren arabera
	const first = answers[0] || {};
	$("#answer-type-select")
		.val(first.formatua === "audioa" ? "audio" : (first.irudia ? "image" : "text"))
		.trigger("change");

    updateExerciseForm("multiple-choice");
	updateAnswerButtons();
	$("input[name='erantzun-zuzena']").checkboxradio("refresh");
}

// --- Letra zopa (lz): erantzunak = bilatu beharreko hitzak ---
function P5_fillSoup(answers) {

	const $words = $("#soup-block .soup-word").val("");

	answers.forEach(function (a, i) {
		if (i < $words.length) {
			$words.eq(i).val(a.edukia || "");
		}
	});
}

// --- Lotu (lt): galdera = 1. bikotearen ezkerrekoa, erantzunak[0] = eskuinekoa ---
function P5_mediaPreviewUrl(m) {
    if (!m) return "";
    if (typeof m === "string") return m.replace(/^\[/, "");
    if (m.__localMedia && m.file) return URL.createObjectURL(m.file);
    return "";
}

function P5_fillJoin(galdera, answers) {
    const $rows = $("#join-block .join-row");

    $rows.find("input[type=text]").val("");
    $rows.find("input[type=file]").val("").removeData("existingUrl");
    $rows.find(".join-left-preview, .join-right-preview").attr("src", "").hide();

    const $row1 = $rows.eq(0);
    const left  = galdera || {};
    const right = (answers && answers[0]) || {};

    $row1.find(".join-left-text").val(left.edukia || "");
    $row1.find(".join-right-text").val(right.edukia || "");

    [["left", left], ["right", right]].forEach(function (p) {
        const side = p[0], data = p[1];
        if (data.irudia) {
            $row1.find(".join-" + side + "-image").data("existingUrl", data.irudia);
            $row1.find(".join-" + side + "-preview")
                 .attr("src", P5_mediaPreviewUrl(data.irudia))
                 .show();
        }
    });
}

// --- Klasifikazioa (ah): 8 erantzun ordenan, 2 talde bakoitzeko ---
function P5_fillClassify(galdera, answers) {

    const $words  = $("#classify-block .classify-word").val("");
    const $labels = $("#classify-block .classify-label").val("");

    $labels.eq(0).val((galdera && galdera.edukia) || "");

    (answers || []).forEach(function (a, i) {
        if (i < CLASSIFY_GROUP_SIZE) {
            $words.eq(i).val(a.edukia || "");
        }
    });
}

var GALDERA_DEFAULT_CHAR = ".";


function P5_setRecorderVisibility($rec, isAudio) {
    if (isAudio) {
        $rec.find(".btn-rec-start, .btn-rec-stop").show();
    } else {
        $rec.find(".btn-rec-start, .btn-rec-stop").hide();
        $rec.find(".rec-player").hide();
    }
}

async function saveGalderaP5() {
    if (!P5.activityId || !P5.questionId) {
        alert(t("Question_fail"));
        return false;
    }

    const isDraft =
        P5.activityId.startsWith("LOCAL_") &&
        P5_DRAFT &&
        P5_DRAFT.activityId === P5.activityId;

    const lang = P5.lang || userSettings.hizkuntza || "eu";

    if (lang !== (userSettings.hizkuntza || "eu")) {
        alert(t("Lang_change"));
        return false;
    }

    let activity;
    let mota;

    if (isDraft) {
        if (!P5_DRAFT.galderak[P5.questionId]) {
            alert(t("Zirr"));
            return false;
        }

        mota = P5_DRAFT.mota || "mp";
        activity = { mota: mota };
    } else {
        activity = await getAriketaDB_P(P5.activityId);

        if (!activity) {
            alert(t("FB_error"));
            return false;
        }

        mota = activity.mota || "mp";
    }

    let extraQuestions = [];

    // Enuntziatua
    const enuntziatua = ($("#enuntziatua").val() || "").trim();

    if (!enuntziatua) {
        alert(t("stat_write"));
        return false;
    }

    // Galdera
    // Galdera multimedia: irudia edo audioa, AUKERAKOA (ariketa mota guztietan)
    let galderaMedia = null;   // { irudia } edo { audioa }

    if ($("#galdera-type-select").val() === "image") {
        const gImg = P5_stageImageInput($("#galdera-irudia"));

        if (gImg) galderaMedia = { irudia: gImg };
    } else {
        const gAudio = P5_stageRecorder($("#galdera-audio-recorder"));

        if (gAudio) galderaMedia = { audioa: gAudio };
    }

    let galdera = null;

    if (mota === "mp") {
        let galderaMedia = null;   // { irudia } edo { audioa }

        if ($("#galdera-type-select").val() === "image") {
            const gImg = P5_stageImageInput($("#galdera-irudia"));

            if (gImg) galderaMedia = { irudia: gImg };
        } else {
            const gAudio = P5_stageRecorder($("#galdera-audio-recorder"));

            if (gAudio) galderaMedia = { audioa: gAudio };
        }

        if (galderaMedia) {
            galdera = galderaMedia.irudia
                ? { edukia: "", formatua: "irudia", irudia: galderaMedia.irudia }
                : { edukia: galderaMedia.audioa, formatua: "audioa" };
        }
    }

    // Erantzunak
    let erantzunak;

    if (mota === "mp") {
        erantzunak = await P5_collectMp();

        if (erantzunak.length < MIN_ANSWERS) {
            alert(P5_minAnswersMsg());
            return false;
        }

    } else if (mota === "lz") {
        const words = P5_collectSoup();

        if (!words.length) {
            alert(t("min_word"));
            return false;
        }

        const tooLong = words.find(function (w) {
            return w.edukia.length > SOUP_MAX_LETTERS;
        });

        if (tooLong) {
            alert(
                t("alert_soup_word_too_long")
                    .replace("{word}", tooLong.edukia)
                    .replace("{max}", SOUP_MAX_LETTERS)
            );
            return false;
        }

        const pairs = words.map(function(w) {
            return {
                galdera: {
                    edukia: w.edukia,
                    formatua: "testua"
                },
                erantzunak: [w]
            };
        });

        galdera = pairs[0].galdera;
        erantzunak = pairs[0].erantzunak;
        extraQuestions = pairs.slice(1);

    } else if (mota === "lt") {
        const pairs = await P5_collectJoin();

        if (!pairs) return false;

        galdera = pairs[0].galdera;
        erantzunak = pairs[0].erantzunak;
        extraQuestions = pairs.slice(1);

    } else if (mota === "ah") {
        const groups = P5_collectClassify();

        if (!groups) return false;

        galdera = groups[0].galdera;
        erantzunak = groups[0].erantzunak;
        extraQuestions = groups.slice(1);

    } else {
        alert(t("error"));
        return false;
    }

    if (!erantzunak || erantzunak.length === 0) {
        alert(t("min_question"));
        return false;
    }

    // Multiple Choice: gutxienez erantzun zuzen bat
    if (
        mota === "mp" &&
        !erantzunak.some(a => a.zuzena === true)
    ) {
        alert(t("alert_no_correct_answer"));
        return false;
    }

    const version = {
        mota: mota,
        enuntziatua: enuntziatua,
        erantzunak: erantzunak,
        language: lang
    };

    version.galdera = galdera || " ";

    if (isDraft) {
        // ----------------------------------
        // Zirriborroa
        // ----------------------------------

        P5_DRAFT.galderak[P5.questionId][lang] = version;
        P5.versions[lang] = version;

        extraQuestions.forEach(function(pair) {
            const id = P5_newLocalQuestionId();

            P5_DRAFT.galderak[id][lang] = {
                mota: mota,
                enuntziatua: enuntziatua,
                galdera: pair.galdera,
                erantzunak: pair.erantzunak,
                language: lang
            };
        });

        console.log(
            "Pregunta guardada en borrador:",
            P5.questionId
        );

        alert(
            t("alert_saved_locally")
                .replace("{questionId}", P5.questionId)
                .replace("{lang}", lang)
        );

    } else {
        // ----------------------------------
        // ACTIVIDAD PUBLICADA: FIREBASE
        // ----------------------------------

        const uploadedFiles = [];
        let firebaseSaved = false;

        try {
            // Resolver audio e imágenes locales de la pregunta actual
            const resolvedVersion = await P5_resolveDraftMedia(
                P5_cloneDraftValue(version),
                P5.activityId,
                P5.questionId,
                lang,
                uploadedFiles
            );

            // Guardar pregunta actual sin modificar las demás
            await saveGalderaVersionDB_P(
                P5.activityId,
                P5.questionId,
                lang,
                resolvedVersion
            );

            firebaseSaved = true;
            P5.versions[lang] = resolvedVersion;

            // Crear y guardar las preguntas adicionales
            for (const pair of extraQuestions) {
                const newQuestionId =
                    await insertNewQuestionDB_P(P5.activityId);

                const extraVersion = {
                    mota: mota,
                    enuntziatua: enuntziatua,
                    galdera: pair.galdera,
                    erantzunak: pair.erantzunak,
                    language: lang
                };

                const resolvedExtra = await P5_resolveDraftMedia(
                    P5_cloneDraftValue(extraVersion),
                    P5.activityId,
                    newQuestionId,
                    lang,
                    uploadedFiles
                );

                await saveGalderaVersionDB_P(
                    P5.activityId,
                    newQuestionId,
                    lang,
                    resolvedExtra
                );
            }

            console.log(
                "Pregunta guardada en actividad publicada:",
                P5.activityId,
                P5.questionId
            );

            alert(t("alert_publish_success"));

        } catch (error) {
            console.error(
                "Error guardando pregunta en Firebase:",
                error
            );

            // No borrar medios si la pregunta principal ya se guardó.
            if (!firebaseSaved) {
                for (const path of uploadedFiles) {
                    try {
                        await deleteFile("multimedia", path);
                    } catch (cleanupError) {
                        console.error(
                            "Error eliminando archivo:",
                            path,
                            cleanupError
                        );
                    }
                }
            }

            throw error;
        }
    }

    return true;
}

// Guarda una referencia al audio local, sin subirlo a Supabase.
function P5_stageRecorder($rec) {
    const localPath = $rec.data("audioPath");

    if (localPath) {
        return {
            __localMedia: true,
            type: "audio",
            path: localPath
        };
    }

    const src = $rec.find(".rec-source").attr("src");

    // Conserva una URL que ya existía.
    return (src && /^https?:/.test(src)) ? src : null;
}

// Guarda el archivo de imagen seleccionado, sin subirlo.
function P5_stageImageInput($input) {
    const file = $input[0] &&
                 $input[0].files &&
                 $input[0].files[0];

    if (file) {
        return {
            __localMedia: true,
            type: "image",
            file: file,
            name: file.name,
            mimeType: file.type
        };
    }

    return $input.data("existingUrl") || null;
}

function P5_minAnswersMsg(questionId) {
    var m = t("alert_min_answers");
    if (m === "alert_min_answers")
        m = "Multiple choice: gutxienez {min} erantzun bete behar dira / Debes rellenar al menos {min} respuestas.";
    m = m.split("{min}").join(MIN_ANSWERS);
    return questionId ? questionId + ": " + m : m;
}

// --- Multiple choice: ikusgai dauden errenkadak bakarrik ---

async function P5_collectMp() {
    const $rows = $("#answers-block .answer-row.is-active");
    const out = [];

    for (let i = 0; i < $rows.length; i++) {
        const $row = $rows.eq(i);
        const text = ($row.find(".answer-text input").val() || "").trim();
        const $rec = $row.find(".audio-recorder");
        const $img = $row.find("input[type=file]");

        const audio = P5_stageRecorder($rec);
        const img = P5_stageImageInput($img);

        let a;

        if (audio) {
            a = {
                edukia: text,
                formatua: "audioa",
                audioa: audio
            };
        } else if (img) {
            a = {
                edukia: text,
                formatua: "irudia",
                irudia: img
            };
        } else if (text) {
            a = {
                edukia: text,
                formatua: "testua"
            };
        } else {
            continue;
        }

        a.zuzena = $row.find("input[type=radio]").prop("checked");
        out.push(a);
    }

    return out;
}


var SOUP_MAX_LETTERS = 9;
// --- Letra zopa ---
function P5_collectSoup() {

	const out = [];

	$("#soup-block .soup-word").each(function () {

		const w = $(this).val().trim();

		if (w) {
			out.push({
				edukia: w,
				formatua: "testua",
				zuzena: true
			});
		}
	});

	return out;
}



// galdera       = lado izquierdo
// erantzunak[0] = lado derecho (zuzena: true)
// Formato: texto en edukia, formatua "testua" y, si hay imagen, campo irudia
// --- Lotu: devuelve UNA pareja por cada fila rellenada ---
// pareja = { galdera: lado izquierdo, erantzunak: [lado derecho con zuzena:true] }
async function P5_collectJoin() {
    const $rows = $("#join-block .join-row");
	const pairs = [];

	// Gakoen ordena JSON-ean bezala: edukia, formatua, irudia, zuzena
	function side(text, img) {
		const o = {
			edukia:   text,
			formatua: text ? "testua" : "irudia"
		};
		if (img) o.irudia = img;
		return o;
	}

	for (let i = 0; i < $rows.length; i++) {

		const $row = $rows.eq(i);

		const leftText  = $row.find(".join-left-text").val().trim();
		const rightText = $row.find(".join-right-text").val().trim();

		const leftFile  = $row.find(".join-left-image")[0];
		const rightFile = $row.find(".join-right-image")[0];

		const hasLeft  = !!leftText  || !!(leftFile  && leftFile.files  && leftFile.files[0])  || !!$row.find(".join-left-image").data("existingUrl");
		const hasRight = !!rightText || !!(rightFile && rightFile.files && rightFile.files[0]) || !!$row.find(".join-right-image").data("existingUrl");

		// Errenkada guztiz hutsa -> saltatu
		if (!hasLeft && !hasRight) continue;

		// Erdi beteta -> errorea
		if (!hasLeft || !hasRight) {
            alert(t("alert_pair_incomplete").replace("{number}", i + 1));
            return null;
        }

		const leftImg  = P5_stageImageInput($row.find(".join-left-image"));
        const rightImg = P5_stageImageInput($row.find(".join-right-image"));

		const answer = side(rightText, rightImg);
		answer.zuzena = true;

		pairs.push({
			galdera:    side(leftText, leftImg),
			erantzunak: [answer]
		});
	}

	if (!pairs.length) {
		alert(t("alert_pair"));
		return null;
	}

	return pairs;

}


// --- Klasifikazioa: hitzak ordenan, item id-ekin ---
var CLASSIFY_GROUP_SIZE = 2;
var CLASSIFY_GROUPS = 4;

// --- Klasifikazioa: talde bakoitza = galdera bat ---
// galdera       = etiqueta del grupo
// erantzunak[]  = palabras del grupo (el id se pone al publicar)
function P5_collectClassify() {

    const $words  = $("#classify-block .classify-word");
    const $labels = $("#classify-block .classify-label");
    const groups = [];

    for (let g = 0; g < CLASSIFY_GROUPS; g++) {

        const words = [];

        for (let k = 0; k < CLASSIFY_GROUP_SIZE; k++) {
            const w = ($words.eq(g * CLASSIFY_GROUP_SIZE + k).val() || "").trim();
            if (w) words.push(w);
        }

        if (!words.length) continue;

        let label = ($labels.eq(g).val() || "").trim();
        if (!label) label = words[0].charAt(0).toUpperCase();

        groups.push({
            galdera: { edukia: label, formatua: "testua" },
            erantzunak: words.map(function (w) {
                return { edukia: w, formatua: "testua" };
            })
        });
    }

    if (!groups.length) {
        alert(t("alert_group"));
        return null;
    }

    return groups;
}

// =====
// ARIKETA ZERRENDA
// =====

async function refreshAriketak() {
    const block = $("#lesson-list-block");
    block.empty();

    try {
        const ariketak = await getAriketakDB_P();

        if (!ariketak || ariketak.length === 0) {
            block.append(
                $("<p>").text(t("msg_no_published_exercises"))
            );
            return;
        }

        for (const a of ariketak) {
            const btn = $(`
                <a href="#page-t-3"
                   class="ui-btn ui-mini ui-btn-block ui-corner-all"
                   data-transition="none"
                   style="padding:0;display:block;width:100%;margin:8px 0;box-sizing:border-box;text-decoration:none;">
                    <table style="width:100%;border-collapse:collapse;text-align:left;">
                        <tr>
                            <td class="activity-id" style="padding:6px 10px;"></td>
                        </tr>
                        <tr>
                            <td class="activity-type" style="padding:6px 10px;"></td>
                        </tr>
                        <tr>
                            <td class="activity-count" style="padding:6px 10px;"></td>
                        </tr>
                    </table>
                </a>
            `);

            btn.find(".activity-id").text(a.izena || a.id);
            btn.find(".activity-type").text(motaLabel(a.mota));
            
            const count = a.questionCount || 0;

            btn.find(".activity-count").text(
                count + " " + t(count === 1 ? "activity_question_one" : "activity_question_many")
            );

            btn.on("vclick", function() {
                userSettings.selectedActivity = a.id;
                userSettings.selectedQuestion = null;
                saveSession();
            });

            block.append(btn);
        }

        block.enhanceWithin();

    } catch (error) {
        console.error("Error al cargar ejercicios:", error);
        block.append(
            $("<p>").text(t("error_exe"))
        );
    }
}


// ---------- Multiple choice: erantzunak gehitu / kendu (4tik 8ra) ----------
var MIN_ANSWERS = 4;
var MAX_ANSWERS = 8;

function updateAnswerButtons() {
    var n = $("#answers-block .answer-row.is-active").length;
    setEnabled($("#btn-add-answer"), n < MAX_ANSWERS);
    setEnabled($("#btn-remove-answer"), n > MIN_ANSWERS);
}

$(document).on("vclick", "#btn-add-answer", function () {
    var $next = $("#answers-block .answer-row").not(".is-active").first();
    if ($next.length > 0) {
        $next.addClass("is-active").show();
    }
    updateAnswerButtons(); // beti eguneratu, bukaeran ere
});

$(document).on("vclick", "#btn-remove-answer", function () {
    var $rows = $("#answers-block .answer-row.is-active");
    if ($rows.length <= MIN_ANSWERS) {
        updateAnswerButtons();
        return;
    }

    var $last = $rows.last();
    var $rec = $last.find(".audio-recorder");

    if (activeRecorder && $rec.length && activeRecorder[0] === $rec[0]) {
        alert(t("rec_going"));
        return;
    }

    // garbitu erantzun hori
    $last.find("input[type=text]").val("");
    $last.find("input[type=file]").val("");
    $rec.removeData("audioPath");
    $rec.find(".rec-file-name").text("");
    $rec.find(".rec-player").hide();
    setEnabled($rec.find(".btn-rec-start"), true);
    setEnabled($rec.find(".btn-rec-stop"), false);

    // zuzena kendutako erantzuna bazen, itzuli lehenengora (A)
    var $radio = $last.find("input[type=radio]");
    if ($radio.prop("checked")) {
        $("#erantzuna-a").prop("checked", true);
    }
    $("input[name='erantzun-zuzena']").checkboxradio("refresh");

    $last.removeClass("is-active").hide();
    updateAnswerButtons();
});


// Copia objetos conservando los File/Blob originales.
function P5_cloneDraftValue(value) {
    if (value === null || typeof value !== "object") {
        return value;
    }

    if (typeof Blob !== "undefined" && value instanceof Blob) {
        return value;
    }

    if (Array.isArray(value)) {
        return value.map(P5_cloneDraftValue);
    }

    const copy = {};

    Object.keys(value).forEach(function (key) {
        copy[key] = P5_cloneDraftValue(value[key]);
    });

    return copy;
}

// Recorre todos los campos y sustituye los medios locales por sus URLs.
async function P5_resolveDraftMedia(value, activityId, questionId, lang, uploadedFiles) {
    if (value === null || value === undefined) {
        return value;
    }

    if (value && typeof value === "object" && value.__localMedia) {
        return await P5_uploadDraftMedia(
            value,
            activityId,
            questionId,
            lang,
            uploadedFiles
        );
    }

    if (Array.isArray(value)) {
        const result = [];

        for (const item of value) {
            result.push(
                await P5_resolveDraftMedia(
                    item,
                    activityId,
                    questionId,
                    lang,
                    uploadedFiles
                )
            );
        }

        return result;
    }

    if (typeof value === "object") {
        const result = {};

        for (const key of Object.keys(value)) {
            result[key] = await P5_resolveDraftMedia(
                value[key],
                activityId,
                questionId,
                lang,
                uploadedFiles
            );
        }

        return result;
    }

    return value;
}


// Comprueba que el enunciado contiene texto o un audio local/URL.
function P5_hasStatement(value) {
    if (typeof value === "string") {
        return value.trim().length > 0;
    }

    return !!(
        value &&
        typeof value === "object" &&
        (
            value.__localMedia ||
            value.type === "audio"
        )
    );
}



async function P5_publishExercise() {

    if (!P5_DRAFT || !P5_DRAFT.activityId) {
        alert(t("alert_exe"));
        return;
    }

    const lang = userSettings.hizkuntza || "eu";

    const questionIds = Object.keys(P5_DRAFT.galderak || {});

    if (!questionIds.length) {
        alert(t("min_question"));
        return;
    }

    // ----------------------------------
    // 1. VALIDAR TODAS LAS PREGUNTAS
    // ----------------------------------

    for (const questionId of questionIds) {

        const versions = P5_DRAFT.galderak[questionId];
        const version = versions ? versions[lang] : null;
    
        if (!version) {
            alert(
                t("alert_question_not_completed")
                    .replace("{questionId}", questionId)
            );
            return;
        }
    
        if (!P5_hasStatement(version.enuntziatua)) {
            alert(
                t("alert_missing_statement")
                    .replace("{questionId}", questionId)
            );
            return;
        }
    
        if (
            !Array.isArray(version.erantzunak) ||
            version.erantzunak.length === 0
        ) {
            alert(
                t("alert_missing_answers")
                    .replace("{questionId}", questionId)
            );
            return;
        }
    
        // Validación de Multiple Choice
        if (P5_DRAFT.mota === "mp") {

            if (version.erantzunak.length < MIN_ANSWERS) {
                alert(P5_minAnswersMsg(questionId));
                return;
            }
    
            if (!version.erantzunak.some(function (answer) {
                return answer.zuzena === true;
            })) {
                alert(
                    t("alert_no_correct_answer")
                        .replace("{questionId}", questionId)
                );
                return;
            }
        }
    }

    // ----------------------------------
    // 2. DESHABILITAR BOTÓN
    // ----------------------------------

    const $button = $("#btn-publish-exercise");

    $button.prop("disabled", true);

    const uploadedFiles = [];
    let firebasePublished = false;

    try {

        // ----------------------------------
        // 3. CALCULAR ID DE ACTIVIDAD
        // ----------------------------------

        const ariketak = await getAriketakDB_P();

        let maxNumber = 0;

        ariketak.forEach(function (activity) {

            const match = String(activity.id).match(/^A(\d+)$/i);

            if (match) {
                maxNumber = Math.max(
                    maxNumber,
                    parseInt(match[1], 10)
                );
            }
        });

        const newActivityId = "A" + (maxNumber + 1);

        // ----------------------------------
        // 4. COPIAR SOLO EL IDIOMA SELECCIONADO
        // ----------------------------------

        const publishedQuestions = {};

        let n = 0;

        for (const questionId of questionIds) {

            n++;
            const newQuestionId = "g" + String(n).padStart(2, "0");

            const version = P5_DRAFT.galderak[questionId][lang];

            const resolved = await P5_resolveDraftMedia(
                P5_cloneDraftValue(version),
                newActivityId,
                newQuestionId,
                lang,
                uploadedFiles
            );

            // Clasificación: id de cada palabra, p. ej. A8_g01_item0_es
            if (P5_DRAFT.mota === "ah" && Array.isArray(resolved.erantzunak)) {
                resolved.erantzunak.forEach(function (a, i) {
                    a.id = newActivityId + "_" + newQuestionId + "_item" + i + "_" + lang;
                });
            }

            // La pregunta contiene exclusivamente el idioma elegido.
            publishedQuestions[newQuestionId] = { [lang]: resolved };
        }
                // ----------------------------------
        // 5. CONSTRUIR ACTIVIDAD
        // ----------------------------------

        const activityData = {
            izena: P5_DRAFT.izena,
            mota: P5_DRAFT.mota,
            galderak: publishedQuestions,
            hizkuntza: lang,
            createdAt: P5_DRAFT.createdAt || new Date().toISOString()
        };

        // ----------------------------------
        // 6. PUBLICAR EN FIREBASE
        // ----------------------------------

        await dbRef
            .child("ariketak")
            .child(newActivityId)
            .set(activityData);

        firebasePublished = true;

        // ----------------------------------
        // 7. LIMPIAR BORRADOR
        // ----------------------------------

        P5_DRAFT = {
            activityId: null,
            izena: "",
            mota: "mp",
            galderak: {},
            currentQuestionId: null,
            createdAt: null
        };

        P5.activityId = null;
        P5.questionId = null;
        P5.versions = {};

        userSettings.selectedActivity = null;
        userSettings.selectedQuestion = null;

        saveSession();

        alert(t("alert_publish_success"));

        $.mobile.changePage("#page-t-2");

    } catch (error) {

        console.error(
            "Error publicando ejercicio:",
            error
        );

        // Solo borrar archivos si Firebase NO llegó a publicar.
        if (!firebasePublished) {

            for (const path of uploadedFiles) {

                try {
                    await deleteFile("multimedia", path);
                } catch (cleanupError) {
                    console.error(
                        "No se pudo eliminar el archivo:",
                        path,
                        cleanupError
                    );
                }
            }
        }

        alert(
            t("alert_publish_error") +
            "\n\n" +
            (error.message || error)
        );

    } finally {

        $button.prop("disabled", false);

    }
}
