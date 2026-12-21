//Galderak kudeatzeko funtzioak
//Ariketa baten barruko galderak erakusten ditu, erabiltzailearen hizkuntzarako soilik.
//Galdera bakoitzerako zerrenda baten botoi bat sortzen du, galdera eraldatzeko konektatuta.

async function refreshGalderak() {
    await P5_discardUnsavedQuestion();
    
    const activityId = userSettings.selectedActivity;
    const $block = $("#question-list-block");


    $block.empty();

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