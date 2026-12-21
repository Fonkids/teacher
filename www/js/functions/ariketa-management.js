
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