// =====================================
// ARIKETAK - P4 eta P5
// =====================================

var creatingNewAriketa = false;


// ---------- P4: ARIKETAK ZERRENDA ----------

async function loadAriketak() {
    const $list = $("#ariketak-list");

    $list.empty();

    try {
        const ariketak = await getAriketakDB_P();

        const entries = Object.entries(ariketak);

        if (entries.length === 0) {
            $list.append(
                '<li class="ariketa-empty">Oraindik ez dago ariketarik sortuta.</li>'
            );
            return;
        }

        entries.forEach(function ([id, ariketa]) {
            const enuntziatua = ariketa.enuntziatua || "Ariketa berria";
            const mota = ariketa.mota || "";
            const elementuak = ariketa.elementuak || {};

            const galderaKopurua = Object.keys(elementuak).length;

            const $item = $("<li>");

            const $link = $("<a>", {
                href: "#",
                class: "ariketa-item",
                "data-id": id
            });

            $("<h3>").text(enuntziatua).appendTo($link);

            $("<p>")
                .text("Mota: " + mota + " | Elementuak: " + galderaKopurua)
                .appendTo($link);

            $item.append($link);
            $list.append($item);
        });

        if ($list.hasClass("ui-listview")) {
            $list.listview("refresh");
        }

    } catch (error) {
        console.error("Errorea ariketak kargatzean:", error);
        alert("Ezin izan dira ariketak kargatu.");
    }
}


// P4 irekitzean zerrenda eguneratu
$(document).on("pageshow", "#page-t-3", function () {
    loadAriketak();
});


// ---------- P4: SORTU ARIKETA BOTOIA ----------

$(document).on("vclick", "#sortu-ariketa", function (e) {
    e.preventDefault();

    creatingNewAriketa = true;

    $.mobile.changePage("#page-t-4");
});


// ---------- P5: FORMULARIOA GARBITU ----------

function resetAriketaForm() {
    $("#exercise-type-select").val("");
    $("#statement-type-select").val("text");
    $("#answer-type-select").val("text");

    $("#enuntziatua").val("");

    // Audio grabazioen datuak eta aurrebistak garbitu
    $("#page-t-4 .audio-recorder").each(function () {
        const $rec = $(this);

        if (activeRecorder && activeRecorder[0] === $rec[0]) {
            return;
        }

        $rec.removeData("audioPath");
        $rec.find(".rec-file-name").text("");
        $rec.find(".rec-source").attr("src", "");
        $rec.find(".rec-player").hide();

        setEnabled($rec.find(".btn-rec-start"), true);
        setEnabled($rec.find(".btn-rec-stop"), false);
    });

    // Erantzunak garbitu eta lehenengo lau aktibatu
    $("#answers-block .answer-row").each(function (index) {
        const $row = $(this);

        $row.find("input[type=text]").val("");
        $row.find("input[type=file]").val("");

        if (index < MIN_ANSWERS) {
            $row.addClass("is-active").show();
        } else {
            $row.removeClass("is-active").hide();
        }
    });

    // Lehen erantzuna zuzena lehenetsi
    $("#erantzuna-a").prop("checked", true);

    // Beste motetako eremuak garbitu
    $(".soup-word, .join-left-text, .join-right-text, .classify-word").val("");
    $(".join-left-image, .join-right-image").val("");

    updateExerciseForm();
    updateAnswerButtons();

    $("input[name='erantzun-zuzena']").each(function () {
        if ($(this).hasClass("ui-checkboxradio")) {
            $(this).checkboxradio("refresh");
        }
    });
}


// P5 irekitzean, ariketa berria sortzen ari bagara, formularioa garbitu
$(document).on("pagebeforeshow", "#page-t-4", function () {
    if (creatingNewAriketa) {
        resetAriketaForm();
        creatingNewAriketa = false;
    }
});


// ---------- P5: DATUAK PRESTATU ----------

function buildAriketaData() {
    const selectedType = $("#exercise-type-select").val();
    const statementType = $("#statement-type-select").val();
    const answerType = $("#answer-type-select").val();

    const enuntziatua = $("#enuntziatua").val().trim();

    if (!selectedType) {
        throw new Error("Aukeratu ariketa mota.");
    }

    if (!enuntziatua) {
        throw new Error("Idatzi galderaren enuntziatua.");
    }

    // Oraingoz ez dugu mota horien Firebase egitura asmatu nahi.
    // Lehenik multiple-choice testu bidezko bertsioa gordetzen dugu.
    if (selectedType !== "multiple-choice") {
        throw new Error(
            "Une honetan multiple-choice ariketak bakarrik gorde daitezke. " +
            "Beste moten Firebase egitura zehaztu behar dugu."
        );
    }

    if (statementType !== "text" || answerType !== "text") {
        throw new Error(
            "Une honetan enuntziatua eta erantzunak testu bidez izan behar dira."
        );
    }

    const answerRows = $("#answers-block .answer-row.is-active");
    const erantzunak = {};

    let correctAnswerFound = false;

    answerRows.each(function (index) {
        const $row = $(this);
        const letter = String.fromCharCode(97 + index); // a, b, c...
        const answerText = $row.find("input[type=text]").val().trim();
        const radioValue = $row.find("input[type=radio]").val();

        if (!answerText) {
            throw new Error("Bete erantzun guztiak.");
        }

        const isCorrect = $row.find("input[type=radio]").prop("checked");

        if (isCorrect) {
            correctAnswerFound = true;
        }

        erantzunak["a" + (index + 1)] = {
            edukia: answerText,
            formatua: "text",
            zuzena: isCorrect
        };
    });

    if (!correctAnswerFound) {
        throw new Error("Aukeratu erantzun zuzena.");
    }

    const tipoFirebase = {
        "multiple-choice": "mp"
    };

    return {
        // Enuntziatu orokorra hutsik uzten dugu oraingoz.
        // #enuntziatua galdera gisa gordetzen da behean.
        enuntziatua: "",

        hizkuntza: userSettings.language || "eu",
        mota: tipoFirebase[selectedType],

        elementuak: {
            g01: {
                galdera: {
                    edukia: enuntziatua,
                    formatua: "text"
                },
                erantzunak: erantzunak,
                ordena: 1
            }
        }
    };
}


// ---------- P5: GORDE ----------

async function saveNewAriketa() {
    try {

        const fbUser = firebase.auth().currentUser;
        console.log("FB user al guardar:", fbUser ? fbUser.uid : null);
        if (!fbUser) {
            alert("Saioa iraungi da. Hasi saioa berriro.");
            $.mobile.changePage("#page-t-0");
            return;
        }
        const data = buildAriketaData();

        const newId = await createAriketaDB_P(data);

        console.log("Ariketa gordeta. ID:", newId);

        alert("Ariketa ondo gorde da.");

        // P4ra itzuli; pageshow gertaerak zerrenda berrituko du
        $.mobile.changePage("#page-t-3");

    }catch (error) {
        console.error("Ariketa gordetzeko errorea:");
        console.error("Name:", error.name);
        console.error("Code:", error.code);
        console.error("Message:", error.message);   
        console.error("Full error:", error);
    
        alert(
            "Errorea gordetzean:\n" +
            (error.code || error.name) + "\n" +
            error.message
        );
    }
}


