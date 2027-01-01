/*
 * $Id: functions.js Oct 9, 2023 9:41:54 AM tta2627$
 * 
 * Copyright (C) 2023 Maider Huarte Arrayago
 * Copyright (C) 2026 Erlantz Alonso Santamarina
 * Copyright (C) 2026 Irati Zuazo Sixto
 * 
 * This file is derived from files that were part of TTA2627_08v3_www.zip and other TTA2627 example files
 * 
 * TTA2627_08v3_www.zip and other examples are intended
 * for learning purpouses only.
 * 
 * TTA2627_08v3_www.zip is free software: you can redistribute it and/or modify it under
 * the terms of the GNU General Public License as published by the Free Software
 * Foundation, either version 3 of the License, or (at your option) any later
 * version.
 * 
 * TTA2627_08v3_www.zip is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
 * FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details
 * <http://www.gnu.org/licenses/>.
 */

// ---------- Laguntzailea: botoiak gaitu / desgaitu ----------
// <button> elementuak ez dira beti jQuery Mobile "button widget" gisa hasieratzen,
// beraz .button("disable") ez da fidagarria. Honek kasu guztietan funtzionatzen du.
function setEnabled($el, enabled) {
    $el.each(function () {
        var $b = $(this);
        $b.prop("disabled", !enabled)
          .attr("aria-disabled", !enabled)
          .toggleClass("ui-state-disabled ui-disabled", !enabled);
        $b.closest("div.ui-btn").toggleClass("ui-state-disabled ui-disabled", !enabled);
    });
}

$(document).on(
    "change",
    "#answer-type-select",
    function() {
        if ($("#answers-block").is(":visible")) {

            const answer =
                $("#answer-type-select").val();

            $("#answers-block .answer-text")
                .toggle(answer === "text");

            $("#answers-block .answer-audio")
                .toggle(answer === "audio");

            $("#answers-block .answer-image")
                .toggle(answer === "image");
        }
    }
);

$(document).on("change", "#activity-title", function () {
    if (P5_DRAFT && P5_DRAFT.activityId === userSettings.selectedActivity) {
        P5_DRAFT.izena = $(this).val().trim();
        console.log(t("borr_act"), P5_DRAFT.izena);
    }
});

$(document).on(
    "change",
    "#group-title",
    async function() {
        const newName =
            $(this)
                .val()
                .trim();
        if (!newName)
            return;
        try {
            await updateGroupDB_P(
                userSettings.selectedGroup,
                {
                    izena:
                        newName
                }
            );
            console.log(
                "Group renamed:",
                newName
            );
        }
        catch(error) {
            console.error(error);
        }
    }
);

$(document).on("pagecreate", "#page-t-4", function () {
    updateAnswerButtons();
});


function buildHeader() {
    var header = $(
        '<div data-role="header" data-position="fixed" data-id="app-header" class="app-header">' +
          '<table class="app-header__table"><tbody><tr>' +
            '<td class="app-header__left"></td>' +
            '<td class="app-header__center">' +
              '<img src="img/LOGO_letrak.png" alt="Logo" class="app-header__logo">' +
            '</td>' +
            '<td class="app-header__right"></td>' +
          '</tr></tbody></table>' +
        '</div>'
    );

    // Info button
    var infoBtn = $(
        '<a href="#page-t-9" class="app-header__btn ui-btn ui-mini ui-corner-all ui-icon-info ui-btn-icon-left" data-i18n="info">' +
            t("info") +
        '</a>'
    );

    // Settings button
    var settingsBtn = $(
        '<a href="#page-t-10" class="app-header__btn ui-btn ui-mini ui-corner-all ui-icon-gear ui-btn-icon-left" data-i18n="settings">' +
            t("settings") +
        '</a>'
    );

    header.find(".app-header__left").append(infoBtn);
    header.find(".app-header__right").append(settingsBtn);

    return header;
}

function buildFooter(back, backLabel, next, nextLabel, nextIcon) {

    var backHtml = back
        ? backBtn(back, backLabel)
        : "";

    var nextHtml = next
        ? nextBtn(next, nextLabel, nextIcon)
        : "";

    var html =
        '<div data-role="footer" data-position="fixed" data-id="app-footer">' +
        '<table style="width:100%; table-layout:fixed; text-align:center;"><tr>' +
        '<td style="text-align:left;width:45%">' + backHtml + '</td>' +
        '<td style="width:10%"><p style="margin:0">2026<br/>2027</p></td>' +
        '<td style="text-align:right;width:45%">' + nextHtml + '</td>' +
        '</tr></table></div>';

    return $(html);
}

function backBtn(target, label) {
    if (target === "exit") {
        return '<a href="#" class="btn-exit ui-btn ui-icon-arrow-l ui-btn-icon-left ui-mini ui-corner-all" data-i18n="exit">' + t("exit") + '</a>';
    }
    if (target === "back") { // history back
        return '<a href="#" data-rel="back" class="ui-btn ui-icon-arrow-l ui-btn-icon-left ui-mini ui-corner-all" data-i18n="' + label + '">' + t(label) + '</a>';
    }
    return '<a href="' + target + '" class="btn-back ui-btn ui-icon-arrow-l ui-btn-icon-left ui-mini ui-corner-all" data-transition="slidefade" data-direction="reverse" data-i18n="' + label + '">' + t(label) + '</a>';
}

function nextBtn(next, label, icon) {
    return next
        ? '<a href="' + next + '" class="btn-next ui-btn ui-icon-' + (icon || "plus") + ' ui-btn-icon-right ui-mini ui-corner-all" data-transition="slidefade" data-i18n="' + label + '">' + t(label) + '</a>'
        : '';
}

document.addEventListener(
    "deviceready",
    async function() {
   
        const logged = await autoLogin_P();
        if (logged) {
            $.mobile.changePage(
                "#page-t-1"
            );
        } else {
            $.mobile.changePage(
                "#page-t-0"
            );
        }
    }
);


$(document).on("vclick", function (e) {
    console.log("VCCLICK reached document, target id:", e.target.id);
});

$(document).on(
    "vclick",
    "#logout",
    async function() {

        console.log("Saioa ixten!! Agur!! :(");

        try {
            await logout_P();
            $.mobile.changePage("#page-t-0");
        }
        catch(error) {
            console.error("Logout failed:",error);
        }
    }
);


$(document).on("change", "#new-username", async function() {

    const alias = $(this).val().trim();

    if (!alias) {
        alert("El nombre de usuario no puede estar vacío.");
        $(this).val(userSettings.alias || "");
        return;
    }

    userSettings.alias = alias;

    await saveProfileAutomatically({
        username: alias
    });

    alert(t("alert_name"));
});


$(document).on("change", "#lang-select", async function() {

    const lang = $(this).val() || "eu";

    userSettings.hizkuntza = lang;

    await saveProfileAutomatically({
        hizkuntza: lang
    });
});

//SAIOEN HASIERA/SORRERA

$(document).on(
    "vclick",
    "#fonkids-login",
    login
);

$(document).on(
    "vclick",
    "#fonkids-signup",
    signup
);

//Footer-a automatikoki babesteko!
$(document).on("pageshow", ".ui-page", function () {

    const $page = $(this);
    const $footer = $page.find(".ui-footer");

    if (!$footer.length) return;

    const footerHeight = $footer.outerHeight(true);

    $page.find(".ui-content").css(
        "padding-bottom",
        (footerHeight + 20) + "px"
    );

});

$(document).on(
    "pageshow",
    "#page-t-9,#page-t-10",
    refreshProfilePages
);

$(document).on(
    "pageshow",
    "#page-t-6",
    async function()
    {
        const taldeak = await getTaldeakDB_P();

        const taldea = taldeak.find( t => t.id === userSettings.selectedGroup );
        if (taldea) {
            $("#group-title").val(taldea.izena);
        }
        refreshIkasleak();
    }
);

$(document).on(
    "pageshow",
    "#page-t-2",
    refreshAriketak
);

$(document).on(
    "vclick",
    "#btn-delete-exercise",
    ezabatuAriketa
);


$(document).on(
    "pageshow",
    "#page-t-3",
    refreshGalderak
);

$(document).on(
    "pageshow",
    "#page-t-5",
    refreshTaldeak
);

$(document).on(
    "pageshow",
    "#page-t-7",
    refreshStudentProfile
);

//Orrien arteko trantzisioetan funtzioak deitzeko

$(document).on(
    "vclick",
    ".btn-next",
    async function() {

        //P6-ren hurrengoa botoiak talde bat sortzen du!
        if (
            $.mobile.activePage.attr("id")
            === "page-t-5"
        ) {

            const taldea =
                await insertNewGroupDB_P(
                    userSettings.fbuid
                );

            userSettings.selectedGroup = taldea.id;
            saveSession();

        }

    }
);

//Zabaldutako taldea ezabatzeko

$(document).on(
    "vclick",
    "#delete-group",
    async function(e) {
        e.preventDefault();
        const groupName = $("#group-title").val();
        const answer =
            prompt(
                '"' +
                groupName +
                '" idatzi taldea ezabatzeko'
            );
        if (
            answer !== groupName
        ) {
            alert(t("error_group_rm"));
            return;

        }

        try {

            await deleteGroupDB_P(
                userSettings.selectedGroup
            );
            userSettings.selectedGroup =null;
            saveSession();
            alert(t("group_done"));
            $.mobile.changePage("#page-t-5");
        }
        catch(error) {
            console.error(error);
            alert(t("error_group_rm"));

        }

    }

);

//Egindako orrian-bertako opzio tenporalak desegiten dituen atzerakako botoiak

$(document).on(
    "vclick",
    ".btn-back",
    function(e) {
        if (
            userSettings.addMode &&
            $.mobile.activePage.attr("id") === "page-t-6"
        ) {
            e.preventDefault();
            cancelAddMode();
            return false;
        }
    }
);

document.addEventListener(
    "backbutton",
    function(e) {
        if (
            userSettings.addMode &&
            $.mobile.activePage.attr("id") === "page-t-6"
        ) {
            e.preventDefault();
            cancelAddMode();
            return;
        }

        navigator.app.backHistory();
    },
    false
);

function cancelAddMode() {

    userSettings.addMode = false;
    $("#student-search-in-class").val("");
    $("body").removeClass("add-mode");
    $("#add-mode-banner").hide();
    $("#ikasleGuztiak").hide();
    $("#taldekoIkasleak").show();
    saveSession();
    refreshIkasleak();

}

// Orria erakusten denean: Firebase-tik kargatu
$(document).on("pageshow", "#page-t-4", refreshGalderaEditor);

// P5: Galdera gordetzeko botoia
$(document).on("vclick", "#page-t-4 .btn-next", async function(e) {

    e.preventDefault();
    e.stopImmediatePropagation();

    console.log("P5 SAVE BUTTON CLICKED");

    console.log("Activity:", P5.activityId);
    console.log("Question:", P5.questionId);
    console.log("Draft:", P5_DRAFT);

    try {

        const saved = await saveGalderaP5();

        console.log("saveGalderaP5 returned:", saved);

        if (saved) {

            P5_NEW = null;

            $.mobile.changePage("#page-t-3", {
                transition: "slidefade"
            });
        }

    } catch(error) {

        console.error("P5 SAVE FAILED:", error);

        alert(
            t("alert_error_saving") +
            "\n" +
            error.message
        );
    }
});

// Galdera osoa ezabatu (hizkuntza guztiak)

$(document).on("vclick", "#remove-question", function (e) {
    e.preventDefault();
    e.stopPropagation();

    if (!P5.questionId) return;

    if (!confirm(
        t("confirm_delete_question").replace(
            "{questionId}",
            P5.questionId
        )
    )) {
        return;
    }

    delete P5_DRAFT.galderak[P5.questionId];


    P5_DRAFT.currentQuestionId = null;
    P5.questionId = null;
    P5.versions = {};


    userSettings.selectedQuestion = null;
    saveSession();

    console.log("Pregunta eliminada del borrador.");

    $.mobile.changePage("#page-t-3", {
        transition: "slidefade"
    });
});

$(document).on("change", "#galdera-type-select", updateGalderaForm);
$(document).on("pagecreate", "#page-t-4", updateGalderaForm);


// vista previa de la imagen elegida
$(document).on("change", "#galdera-irudia", function () {
    const f = this.files && this.files[0];
    if (f) {
        $("#galdera-irudia-preview").attr("src", URL.createObjectURL(f)).show();
    }
});

$(document).on("vclick", ".btn-next", async function (e) {

    const page = $.mobile.activePage.attr("id");

    if (page === "page-t-2") {

        e.preventDefault();
        e.stopPropagation();
    
        try {
    
            const izena =
                $("#new-activity-title").val().trim();
    
            const mota =
                $("#new-activity-type").val();
    
            userSettings.selectedActivity = P5_createDraft(izena, mota);
    
            userSettings.selectedQuestion = null;
    
            saveSession();
    
            $("#new-activity-title").val("");
    
            $("#new-activity-type").val("mp").selectmenu("refresh");
    
            $.mobile.changePage(
                "#page-t-3",
                { transition: "slidefade" }
            );
    
        }
        catch (error) {
    
            console.error(error);
    
            alert(
                t("alert_create_activity_error") +
                "\n" +
                (error.code || error.message)
            );
    
        }
    }
    else if (page === "page-t-3") {
        e.preventDefault();
        e.stopPropagation();
    
        try {
            const activityId = userSettings.selectedActivity;
    
            if (!activityId) {
                alert(t("Question_fail"));
                return;
            }
    
            let newQuestionId;
    
            const isDraft =
                activityId.startsWith("LOCAL_") &&
                P5_DRAFT &&
                P5_DRAFT.activityId === activityId;
    
            if (isDraft) {
                // Actividad nueva: crear pregunta en el borrador
                newQuestionId = P5_createLocalQuestion();
    
            } else {
                // Actividad publicada: crear pregunta en Firebase
                newQuestionId =
                    await insertNewQuestionDB_P(activityId);
    
                P5.activityId = activityId;
                P5.questionId = newQuestionId;
                P5.lang = userSettings.hizkuntza || "eu";
                P5.versions = {};
            }
    
            userSettings.selectedQuestion = newQuestionId;
            P5_NEW = {
                activityId: activityId,
                questionId: newQuestionId,
                isDraft: isDraft
            };
            saveSession();
    
            $.mobile.changePage("#page-t-4", {
                transition: "slidefade"
            });
    
        } catch (error) {
            console.error(error);
    
            alert(
                t("alert_create_question_error") +
                "\n" +
                (error.code || error.message)
            );
        }
    }
});

$(document).on("vclick", "#btn-publish-exercise", function (event) {
    event.preventDefault();
    P5_publishExercise();
});

$(document).on("pagecreate", "#page-t-4", function () {
    $("#soup-block .soup-word").attr("maxlength", SOUP_MAX_LETTERS);
});


async function deleteGalderaDB_P(activityId, questionId) {
    await dbRef
        .child("ariketak/" + activityId + "/galderak/" + questionId)
        .remove();
}

$(document).on("vclick", "#toggle-lesson-list", function(e) {

    e.preventDefault();

    const block = $("#lesson-list-block");

    block.toggle();

    const visible = block.is(":visible");

    $(this).attr("aria-expanded", visible ? "true" : "false");

});
