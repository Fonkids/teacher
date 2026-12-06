/*
 * $Id: functions.js Oct 9, 2023 9:41:54 AM tta2627$
 * 
 * Copyright (C) 2023 Maider Huarte Arrayago
 * 
 * This file is part of TTA2627_08v3_www.zip.
 * 
 * TTA2627_08v3_www.zip is intended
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

function check(i) {//V1
	//	console.log("check 1");

	results.answered++;

	var answer = $("input[name='radio-choice-" + i + "']:checked").val();

	if (tests[i].resp[answer].isCorrect) {
		alert("CORRECT");
		results.corrects++;
	}
	else {
		alert("WRONG");
		$("#button-" + i + "-2").css("display", "block");
	}

	$(".res-1").text("" + results.corrects + "/" + results.answered);
	$(".res-2").text("" + (results.corrects * 100 / results.answered).toFixed(2) + "%");

	$("label[id|='label-radio-choice-" + i + "']").each( //V2
		function(rI) {
			if (!tests[i].resp[rI].isCorrect)
				$(this).css("color", "darkred");
			else
				$(this).css({ "color": "white", "background-color": "rgb(100, 150, 100)", "font-size": "24px" });
		}
	);

	$("#button-" + i + "-1").addClass("ui-disabled"); //V2

	//	console.log("check 2");
}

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

// ---------- Audio grabaketa (berrerabilgarria) ----------
// Une berean grabazio bakarra egon daiteke martxan.
var activeRecorder = null;

function startAudioRecord($rec) {
    if (activeRecorder) {
        alert("Beste grabazio bat martxan dago.");
        return;
    }
    if (typeof audio === "undefined" || typeof audio.doStartRecord !== "function") {
        alert("Ezin da grabazioa hasi: audio sistema ez dago erabilgarri.");
        return;
    }

    var started = false;
    try {
        // doStartRecord() true itzultzen du bakarrik grabaketa hasi bada
        started = audio.doStartRecord() === true;
    } catch (error) {
        console.error("Grabazioa hasteko errorea:", error);
    }
    if (!started) return;

    activeRecorder = $rec;
    $rec.find(".rec-file-name").text("Grabatzen...");
    $rec.find(".rec-player").hide();
    setEnabled($rec.find(".btn-rec-start"), false);
    setEnabled($rec.find(".btn-rec-stop"), true);
}

function stopAudioRecord($rec) {
    if (!activeRecorder || activeRecorder[0] !== $rec[0]) return;

    var fileFullPath = appDirs.baseStorageAudio() + "recording_" + Date.now() + ".aac";

    audio.doStopRecord_E(
        fileFullPath,
        function() {
            activeRecorder = null;
            $rec.data("audioPath", fileFullPath); // ruta gordetzeko (galdera gordetzean erabili)
            $rec.find(".rec-file-name").text("Grabazioa gordeta");
            $rec.find(".rec-source").attr("src", fileFullPath);
            var player = $rec.find(".rec-player").show()[0];
            player.load();
            setEnabled($rec.find(".btn-rec-stop"), false);
            setEnabled($rec.find(".btn-rec-start"), true);
        },
        function(error) {
            activeRecorder = null;
            console.error("Audio error:", JSON.stringify(error));
            alert("Errorea audioa gordetzean.");
            $rec.find(".rec-file-name").text("");
            setEnabled($rec.find(".btn-rec-stop"), false);
            setEnabled($rec.find(".btn-rec-start"), true);
        }
    );
}

$(document).on("click", ".btn-rec-start", function () {
    if ($(this).prop("disabled")) return;
    startAudioRecord($(this).closest(".audio-recorder"));
});
$(document).on("click", ".btn-rec-stop", function () {
    if ($(this).prop("disabled")) return;
    stopAudioRecord($(this).closest(".audio-recorder"));
});

// ---------- Ariketa formularioa (P5) ----------
function updateExerciseForm() {
    var type = $("#exercise-type-select").val();
    var statement = $("#statement-type-select").val();
    var answer = $("#answer-type-select").val();

    $("#exercise-options").toggle(type !== "");

    $("#statement-text").toggle(statement === "text");
    $("#statement-audio").toggle(statement === "audio");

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

$(document).on("change", "#exercise-type-select, #statement-type-select, #answer-type-select", updateExerciseForm);

$(document).on("pagecreate", "#page-t-4", function () {
    updateExerciseForm();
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
        return '<a href="#" class="btn-exit ui-btn ui-icon-arrow-l ui-btn-icon-left ui-mini ui-corner-all" data-i18n="exit">' + t("Irten") + '</a>';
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

// ---------- Multiple choice: erantzunak gehitu / kendu (4tik 8ra) ----------
var MIN_ANSWERS = 4;
var MAX_ANSWERS = 8;

function updateAnswerButtons() {
    var n = $("#answers-block .answer-row.is-active").length;
    setEnabled($("#btn-add-answer"), n < MAX_ANSWERS);
    setEnabled($("#btn-remove-answer"), n > MIN_ANSWERS);
}

$(document).on("click", "#btn-add-answer", function () {
    var $next = $("#answers-block .answer-row").not(".is-active").first();
    if ($next.length > 0) {
        $next.addClass("is-active").show();
    }
    updateAnswerButtons(); // beti eguneratu, bukaeran ere
});

$(document).on("click", "#btn-remove-answer", function () {
    var $rows = $("#answers-block .answer-row.is-active");
    if ($rows.length <= MIN_ANSWERS) {
        updateAnswerButtons();
        return;
    }

    var $last = $rows.last();
    var $rec = $last.find(".audio-recorder");

    if (activeRecorder && $rec.length && activeRecorder[0] === $rec[0]) {
        alert("Grabazioa martxan dago erantzun honetan. Gelditu lehenengo.");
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
                 * 5. PREVIEW
                 * ------------------------- */

                // Ba azkenean preview-a ez da beharrezkoa, supabase-tik eguneratzea ia-ia doakoa da eta total cloud munduan efizientziaren kontua dago sobrebalorau.
                // #ihatethecloud

                /* -------------------------
                 * 6. UPLOAD TO SUPABASE
                 * ------------------------- */

                const uploadResult =
                    await updateAvatar(
                        userSettings.uid,
                        filename,
                        blob,
                        blob.type
                    );

                console.log(
                    "Supabase upload result:",
                    uploadResult
                );

                alert("Upload successful");

                await refreshProfilePages();

                /* -------------------------
                 * 7. RESET INPUT
                 * ------------------------- */

                document.getElementById("selfie").value = "";

            } catch (err) {

                console.error(
                    "Avatar processing error:",
                    err
                );

                alert(
                    "Avatar processing failed:\n" +
                    (err?.message || err)
                );
                
                console.error(err);
            }
        }
    );
});

// Login eta Login-a mantentzeko

function saveSession() {

    localStorage.setItem(
        "fonkidsTeacherSettings",
        JSON.stringify(userSettings)
    );
}

function loadSession() {

    const saved =
        localStorage.getItem(
            "fonkidsTeacherSettings"
        );

    if (!saved) {
        return false;
    }

    try {

        const settings =
            JSON.parse(saved);

        userSettings =
            settings;

        return true;

    } catch(error) {

        console.error(
            "Session load error:",
            error
        );

        return false;
    }
}

document.addEventListener("deviceready", function() {

        if (loadSession()) {

            console.log(
                "Previous session found:",
                userSettings.uid
            );

            $.mobile.changePage(
                "#page-t-1"
            );

        } else {

            console.log(
                "No previous session"
            );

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
    function() {

        console.log("Saioa ixten!! Agur!! :(");

        localStorage.removeItem(
            "fonkidsTeacherSettings"
        );

        $.mobile.changePage(
            "#page-t-0"
        );
    }
);

$(document).on(
    "vclick",
    "#login",
    function() {

        //FAKING THE LOGIN ALL EPIC STYLE LOL #LMAO

        userSettings.uid = "tty4ThQOkCZs4iQhn6VW910n7VB3";
    
        userSettings.alias = "Erlantz";
        
        userSettings.email = "test@domain.tld";
        
        userSettings.lastLogin = new Date().toISOString();
        
        saveSession();

        $.mobile.changePage(
            "#page-t-1"
        );
    }
);

// PROFILAREN INFORMAZIOA ERAKUSTEN P10 eta P11-n!!

async function refreshProfilePages() {

    // ---------- TEXT ----------
    $("#user-name").text(userSettings.alias);
    $("#settings-username").text(userSettings.alias);

    $("#user-email").text(userSettings.email);
    $("#settings-email").text(userSettings.email);

    $("#user-uid").text(userSettings.uid);

    $("#user-role").text(userSettings.app_role);
    $("#user-language").text(userSettings.hizkuntza);


    $("#user-last-login").text(
        userSettings.lastLogin || "-"
    );

    $("#new-username").val(
        userSettings.alias
    );

    // ---------- AVATAR ----------
    try {

        const avatarUrl =
            await getAvatarUrl(
                userSettings.uid,
                userSettings.pfp
            );

        console.log(
            "Avatar URL:",
            avatarUrl
        );

        $("#user-avatar").attr(
            "src",
            avatarUrl + "?t=" + Date.now()
        );

        $("#settings-avatar").attr(
            "src",
            avatarUrl + "?t=" + Date.now()
        );

    }
    catch(error) {

        console.error(
            "Avatar load failed:",
            error
        );
    }
}

//ERABILTZAILE IZENA ALDATZEN
$(document).on(
    "click",
    "#save-profile-changes",
    function() {

        userSettings.alias = $("#new-username").val();

        saveSession();

        refreshProfilePages();

        alert("Profile saved");
    }
);

//SAIOEN HASIERA/SORRERA

$(document).on(
    "vclick",
    "#fonkids-login",
    async function () {

        try {

            const email = $("#login-email").val().trim();

            const password = $("#login-password").val();

            // FIREBASE LOGIN
            const uid =
                await signinFB_P(
                    email,
                    password
                );

            console.log(
                "Logged in:",
                uid
            );

            // SUPABASE PROFILE
            const supabaseUid =
                await signinSB_P(
                    email,
                    password
                );
            
            console.log(
                "Supabase UID:",
                supabaseUid
            );

            // LOCAL SESSION
            userSettings.uid =
                uid;

                let userData =
                await getUserInfoDB_P(uid);
            
            if (!userData) {
            
                userData = {
            
                    username:
                        email.split("@")[0],
            
                    email:
                        email,
            
                    app_role:
                        "teacher",
            
                    hizkuntza:
                        "eu",
            
                    pfp:
                        "pfp.jpeg",
            
                    role:
                        "authenticated",
            
                    createdAt:
                        Date.now()
            
                };
            
                await insertNewUserDB_P(
                    uid,
                    userData
                );
            
                console.log(
                    "Created missing RTDB user:",
                    uid
                );
            }
            
            userSettings.uid =
                uid;
            
            userSettings.email =
                userData.email;
            
            userSettings.alias =
                userData.username;
            
            userSettings.app_role =
                userData.app_role;
            
            userSettings.hizkuntza =
                userData.hizkuntza;
            
            userSettings.pfp =
                userData.pfp;
            
            userSettings.lastLogin =
                new Date().toISOString();
            
            userSettings.lastLogin =
                new Date().toISOString();

            saveSession();
            alert("FETCHED DATA SAMPLE:\n" + userData.username + "\n" + userData.app_role);

            $.mobile.changePage(
                "#page-t-1"
            );

        }
        catch(error) {

            console.error(error);

            alert(
                "Login failed:\n" +
                error.message
            );

        }

    }
);

$(document).on(
    "vclick",
    "#fonkids-signup",
    async function () {

        try {

            const email =
                $("#signup-email").val();

            const password =
                $("#signup-password").val();

            const alias =
                $("#signup-alias").val();

            // 1. FIREBASE AUTH
            const uid =
                await signupFB_P(
                    email,
                    password
                );

            console.log(
                "Firebase UID:",
                uid
            );

            // 2. SUPABASE PROFILE
            const supabaseUid =
                await signupSB_P(
                    email,
                    password
                );
            
            console.log(
                "Supabase UID:",
                supabaseUid
            );

            await insertNewUserDB_P(uid, {
                username:  alias,
                email:     email,
                app_role:  "teacher",
                hizkuntza: "eu",
                pfp:       "",
                role:      "authenticated",
                createdAt: Date.now()
            });

            // 3. LOCAL SESSION
            userSettings.uid = uid;
            userSettings.email = email;
            userSettings.alias = alias;
            userSettings.lastLogin =
                new Date().toISOString();

            saveSession();

            alert("Kontua sortuta!");

            $.mobile.changePage(
                "#page-t-1"
            );

        }
        catch(error) {

            console.error(error);

            alert(
                "Errorea:\n" +
                error.message
            );

        }

    }
);

//Firebaserako proba botoia

// Firebaserako proba botoia

$(document).on(

    "vclick",

    "#firebase-test",

    async function() {

        const ariketak =
            await getAriketakDB_P();

        const grouped = {};

        for (const q of ariketak) {

            const parts =
                q.id.split("_");

            const activityId =
                parts[0];  // A1, A2...

            const questionId =
                parts[1];  // g01, g02...

            if (!grouped[activityId]) {

                grouped[activityId] = {

                    id: activityId,

                    questions: new Set(),

                    entries: []

                };

            }

            grouped[activityId]
                .questions
                .add(questionId);

            grouped[activityId]
                .entries
                .push(q);

        }

        const activities =
            Object.values(grouped)
                .map(a => ({

                    id: a.id,

                    questionCount:
                        a.questions.size,

                    entryCount:
                        a.entries.length

                }))
                .sort((a, b) =>
                    a.id.localeCompare(
                        b.id,
                        undefined,
                        { numeric: true }
                    )
                );

        console.log(
            "Activities:",
            activities
        );

        for (const a of activities) {

            console.log(
                `${a.id}: ${a.questionCount} galdera (${a.entryCount} hizkuntza-erregistro)`
            );

        }

        alert(
            "Aurkitutako ariketak: " +
            activities.length
        );

    }

);

//Firebasetik datuak lortzeko funtzio laguntzaileak

async function refreshTaldeak() {

    const taldeak =
        await getTaldeakDB_P();

    const myTaldeak =
        taldeak.filter(
            t =>
            t.irakasleaId ===
            userSettings.uid
        );

    console.log(myTaldeak);

}

// esta función si tenemos 4327894 grupos va a echar el freno madaleno porque estamos polleando los irakasleIDs uno a uno contra users en busca del username del irakasle
// baina oraingoz dana de #telekotzil

async function refreshTaldeak() {

    const taldeak =
        await getTaldeakDB_P();

    const block =
        $("#Student-group-list");

    block.empty();

    for (const taldea of taldeak) {

        let teacherName =
            taldea.irakasleaId;

        try {

            const teacher =
                await getUserInfoDB_P(
                    taldea.irakasleaId
                );

            teacherName =
                teacher.username ||
                taldea.irakasleaId;

        }
        catch(error) {

            console.error(error);

        }

        const memberCount =
            Object.keys(
                taldea.kideak || {}
            ).length;

        const btn = $(

            '<a href="#page-t-6"' +
            ' class="ui-btn ui-mini ui-btn-block ui-corner-all"' +
            ' data-transition="slidefade"' +
            ' style="' +
            'padding:0;' +
            'display:block;' +
            'width:100%;' +
            'margin:8px 0;' +
            'box-sizing:border-box;' +
            'text-decoration:none;' +
            '">'+
        
            '<table style="width:100%; border-collapse:collapse; text-align:left;">' +
        
            '<tbody>' +
        
            '<tr>' +
        
            '<td>' +
            taldea.izena +
            '</td>' +
        
            '<td>' +
            memberCount +
            ' ikasle' +
            '</td>' +
        
            '</tr>' +
        
            '<tr>' +
        
            '<td colspan="2">' +
            "Irakaslea:" + teacherName +
            '</td>' +
        
            '</tr>' +
        
            '</tbody>' +
        
            '</table>' +
        
            '</a>'
        
        );
        
        btn.on("click", function() {
        
            userSettings.selectedGroup =
                taldea.id;
        
            saveSession();
        
            console.log(
                "Selected group:",
                taldea.id
            );
        
        });
        
        block.append(btn);

    }

}

async function refreshAriketak() {

    const ariketak =
        await getAriketakDB_P();

    const grouped = {};

    for (const q of ariketak) {

        const parts =
            q.id.split("_");

        const activityId =
            parts[0];

        const questionId =
            parts[1];

        if (!grouped[activityId]) {

            grouped[activityId] = {

                id: activityId,

                questions: new Set(),

                entries: []

            };

        }

        grouped[activityId]
            .questions
            .add(questionId);

        grouped[activityId]
            .entries
            .push(q);

    }

    const activities =
        Object.values(grouped)
        .map(a => ({

            id: a.id,

            questionCount:
                a.questions.size,

            entryCount:
                a.entries.length

        }))
        .sort((a, b) =>
            a.id.localeCompare(
                b.id,
                undefined,
                { numeric: true }
            )
        );

    const block =
        $("#lesson-list-block");

    block.empty();

    for (const a of activities) {

        const btn = $(

            '<a href="#page-t-3"' +
            ' class="ui-btn ui-mini ui-btn-block ui-corner-all"' +
            ' data-transition="slidefade"' +
            ' style="' +
            'padding:0;' +
            'display:block;' +
            'width:100%;' +
            'margin:8px 0;' +
            'box-sizing:border-box;' +
            'text-decoration:none;' +
            '">'+

            '<table style="width:100%; border-collapse:collapse; text-align:left;">' +

            '<tr>' +
            '<td style="padding:6px 10px;">' +
            a.id +
            '</td>' +
            '</tr>' +

            '<tr>' +
            '<td style="padding:6px 10px;">' +
            a.questionCount +
            ' galdera' +
            '</td>' +
            '</tr>' +

            '</table>' +

            '</a>'

        );

        btn.on("click", function() {

            userSettings.selectedActivity =
                a.id;
        
            saveSession();
        
            console.log(
                "Klikatutako ariketa:",
                a.id
            );
        
        });

        block.append(btn);

    }

}

async function refreshGalderak() {

    console.log(
        "selectedActivity:",
        userSettings.selectedActivity
    );

    const activityId =
        userSettings.selectedActivity;

    const questions =
        await getGalderakAriketarenArabera(
            activityId
        );

    const block =
        $("#question-list-block");

    block.empty();

    const grouped = {};

    for (const q of questions) {

        const parts =
            q.id.split("_");

        const questionId =
            parts[1];

        if (!grouped[questionId]) {

            grouped[questionId] = [];

        }

        grouped[questionId].push(q);

    }

    const uniqueQuestions =
        Object.keys(grouped)
        .sort();

    for (const qId of uniqueQuestions) {

        block.append(

            '<a href="#page-t-4"' +
            ' class="ui-btn ui-mini ui-btn-block ui-corner-all"' +
            ' data-transition="slidefade"' +
            ' style="' +
            'padding:0;' +
            'display:block;' +
            'width:100%;' +
            'margin:8px 0;' +
            'box-sizing:border-box;' +
            'text-decoration:none;' +
            '">'+

            '<table style="width:100%; text-align:left;">' +

            '<tr>' +
            '<td>' +
            qId +
            '</td>' +
            '</tr>' +

            '<tr>' +
            '<td>' +
            grouped[qId].length +
            ' hizkuntza' +
            '</td>' +
            '</tr>' +

            '</table>' +

            '</a>'

        );

    }

}

//Talde-izena aldatzeko
$(document).on(
    "change",
    "#group-title",
    async function() {

        const newName =
            $(this).val()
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

//Ikasle-zerrendak kudeatzeko

async function refreshIkasleak() {

    const groupId = userSettings.selectedGroup;

    const taldeak = await getTaldeakDB_P();

    const taldea =
        taldeak.find(
            t => t.id === groupId
        );

    if (taldea) {

        $("#group-title").val(
            taldea.izena
        );

    }
    else {

        $("#group-title").val(
            "Talde ezezaguna"
        );

    }

    let students;

    if (userSettings.addMode) {
    
        $("#ikasleGuztiak").show();
        $("#taldekoIkasleak").hide();
        $("#ikasle-gehitu").addClass("ui-disabled");
        students = await getKanpokoIkasleakDB_P(groupId);
    
    }
    else {
        $("#ikasleGuztiak").hide();
        $("#taldekoIkasleak").show();
        $("#ikasle-gehitu").removeClass("ui-disabled");
        students = await getIkasleakTaldeArabera(groupId);
    
    }

    console.log(
        "Students returned:",
        students
    );

    const block =
        $("#Student-list");

    block.empty();

    for (const student of students) {

        console.log(
            "Rendering student:",
            student
        );

        console.log(
            "Student ID:",
            student.id
        );

        console.log(
            "Student username:",
            student.username
        );

        console.log(
            "Student pfp:",
            student.pfp
        );

        let avatarUrl =
            "img/default-avatar.png";

        try {

            avatarUrl =
                await getAvatarUrl(
                    student.id,
                    "pfp.jpeg"
                );

            console.log(
                "Avatar URL:",
                avatarUrl
            );

        }
        catch(error) {

            console.error(
                "Avatar fetch failed:",
                student.id,
                error
            );

        }

        //ikasle bat gehitu nahi dugunean ez dugu P8-ra joan nahi
        const href = userSettings.addMode ? "#" : "#page-t-7";

        const btn = $(

            '<a href="' + href + '"' +
            ' class="ui-btn ui-mini ui-btn-block ui-corner-all"' +
            ' data-transition="slidefade"' +
            ' style="' +
            'padding:0;' +
            'display:block;' +
            'width:100%;' +
            'margin:8px 0;' +
            'box-sizing:border-box;' +
            'text-decoration:none;' +
            '">'+

            '<table style="width:100%; border-collapse:collapse;">' +

            '<tbody>' +

            '<tr>' +

            '<td rowspan="2" style="width:60px; vertical-align:middle">' +

            '<img src="' +
            avatarUrl +
            '" ' +

            'style="' +
            'width:48px;' +
            'height:48px;' +
            'border-radius:50%;' +
            'object-fit:cover;' +
            'border:1px solid #ccc;' +
            '">' +

            '</td>' +

            '<td>' +

            (student.username || "ALIASIK EZ DU!!") +

            '</td>' +

            (
                userSettings.addMode
                ? ''
                :
                '<td rowspan="2" style="width:50px;text-align:right;vertical-align:middle">' +

                '<button ' +

                'class="kick-student" ' +

                'data-student-id="' + student.id + '" ' +

                'data-student-name="' + (student.username || "") + '">' +

                '✖' +

                '</button>' +

                '</td>'
            ) +

            '</tr>' +

            '<tr>' +

            '<td>' +

            'Puntuazioa: TBD' +

            '</td>' +

            '<td></td>' +

            '</tr>' +

            '</tbody>' +

            '</table>' +

            '</a>'

        );

        btn.on(
            "click",
            async function() {
        
                if (userSettings.addMode) {
        
                    await addStudentToGroupDB_P(
                        userSettings.selectedGroup,
                        student.id
                    );
        
                    cancelAddMode();
        
                    saveSession();
        
                    await refreshIkasleak();
        
                    return;
                }
        
                userSettings.selectedStudent =
                    student.id;
        
                saveSession();
        
            }
        );

        console.log(
            "Generated HTML:"
        );

        console.log(
            btn[0].outerHTML
        );

        block.append(btn);

    }

    console.log(
        "Student list rendered."
    );

}

//Ikasle baten profila erakusteko osotasunean
async function refreshStudentProfile() {

    const studentId =
        userSettings.selectedStudent;

    if (!studentId)
        return;

    const student =
        await getUserInfoDB_P(
            studentId
        );

    $("#student-name").text(
        student.username || "-"
    );

    $("#student-email").text(
        student.email || "-"
    );

    $("#student-uid").text(
        student.id || "-"
    );

    $("#student-role").text(
        student.app_role || "-"
    );

    $("#student-language").text(
        student.hizkuntza || "-"
    );

    $("#student-last-login").text(
        student.lastLogin || "-"
    );

    try {

        const avatarUrl =
            await getAvatarUrl(
                student.id,
                "pfp.jpeg"
            );

        $("#student-avatar").attr(
            "src",
            avatarUrl + "?t=" + Date.now()
        );

    }
    catch(error) {

        console.log(
            "No avatar for student",
            student.id
        );

    }

}

//Ikasle bat taldetik kanporatzeko
$(document).on(

    "click",

    ".kick-student",

    async function(e) {

        e.preventDefault();
        e.stopPropagation();

        const studentId =
            $(this).data("student-id");

        const studentName =
            $(this).data("student-name");

        if (

            !confirm(
                studentName +
                " taldetik kendu?"
            )

        ) {

            return;

        }

        try {

            await removeStudentFromGroupDB_P(

                userSettings.selectedGroup,

                studentId

            );

            await refreshIkasleak();

        }
        catch(error) {

            console.error(error);

            alert(
                "Ezin izan da ikaslea kendu"
            );

        }

    }

);


//Ikasle zerrendan bilatzeko

$(document).on(
    "input keyup",
    "#student-search-in-class",
    function () {

        const filter =
            $(this)
            .val()
            .toLowerCase();

        console.log(
            "Search filter:",
            filter
        );

        $("#Student-list a").each(function () {

            const text =
                $(this)
                .text()
                .toLowerCase();

            const match =
                text.includes(filter);

            console.log(
                text,
                match
            );

            $(this).toggle(match);

        });

    }
);

// Ikasle berriak taldetara gehitzeko

$(document).on(
    "vclick",
    "#ikasle-gehitu",
    function () {

        userSettings.addMode = true;

        $("#add-mode-banner").show();
        $("#ikasleGuztiak").show();
        $("#taldekoIkasleak").hide();

        saveSession();

        refreshIkasleak();

    }
);

async function getKanpokoIkasleakDB_P(groupId) {

    const queryResult =
        await dbRef
        .child("taldeak/" + groupId)
        .get();

    if (!queryResult.exists()) {

        return [];

    }

    const taldea =
        queryResult.val();

    const currentMembers =
        Object.keys(
            taldea.kideak || {}
        );

    const allStudents =
        await getIkasleGuztiakDB_P();

    return allStudents.filter(

        s =>
        !currentMembers.includes(
            s.id
        )

    );

}


// Orrien kargadoreak


$(document).on(
    "pageshow",
    "#page-t-9,#page-t-10",
    refreshProfilePages
);

$(document).on(
    "pageshow",
    "#page-t-6",
    refreshIkasleak
);

$(document).on(
    "pageshow",
    "#page-t-2",
    refreshAriketak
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
                    userSettings.uid
                );

            userSettings.selectedGroup =
                taldea.id;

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

        const groupName =
            $("#group-title").val();

        const answer =
            prompt(
                '"' +
                groupName +
                '" idatzi taldea ezabatzeko'
            );

        if (
            answer !== groupName
        ) {

            alert(
                "Taldea EZ da ezabatu"
            );

            return;

        }

        try {

            await deleteGroupDB_P(

                userSettings.selectedGroup

            );

            userSettings.selectedGroup =
                null;

            saveSession();

            alert(
                "Taldea ezabatu da"
            );

            $.mobile.changePage(
                "#page-t-5"
            );

        }
        catch(error) {

            console.error(error);

            alert(
                "Errorea taldea ezabatzean"
            );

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