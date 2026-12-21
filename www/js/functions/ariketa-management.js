
//Ariketen kudeaketarako funtzioa
//Ariketa zerrenda bistaratzeko, ariketa bakoitzarentzat botoi bat sortzen du.
//Botoia konektatzen du id egokiarekin, klikatzean ariketa horren barruko galderak ikusteko.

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
                   data-transition="slidefade"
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

// Ariketa oso bat ezabatzeko
async function ezabatuAriketa(e){

    e.preventDefault();
    e.stopPropagation();

    const activityId =
        userSettings.selectedActivity;

    if (!activityId) {
        console.error("No activity selected");
        return;
    }

    // Zirriborro lokala bada
    if (activityId.startsWith("LOCAL_")) {

        if (!confirm(
            "Zirriborro hau ezabatu?"
        )) {
            return;
        }

        P5_DRAFT = {
            activityId: null,
            izena: "",
            mota: "mp",
            galderak: {},
            currentQuestionId: null,
            createdAt: null
        };

        userSettings.selectedActivity = null;
        userSettings.selectedQuestion = null;

        saveSession();

        $.mobile.changePage("#page-t-2");
        return;
    }

    // Firebase-ko ariketa bada
    const activityName =
        $("#activity-title").val() || activityId;

    if (!confirm(
        '"' + activityName + '" ezabatu?\n\n' +
        "Ekintza hau ezin da desegin."
    )) {
        return;
    }

    try {

        console.log(
            "Deleting activity:",
            activityId
        );

        await deleteAriketaDB_P(activityId);

        userSettings.selectedActivity = null;
        userSettings.selectedQuestion = null;

        saveSession();

        console.log(
            "Activity deleted:",
            activityId
        );

        $.mobile.changePage(
            "#page-t-2",
            { transition: "slidefade" }
        );

    }
    catch(error) {

        console.error(
            "Error deleting activity:",
            error
        );

        alert(
            "Errorea ariketa ezabatzean:\n" +
            error.message
        );

    }

}
