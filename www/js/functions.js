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

$(document).on("vclick", ".btn-rec-start", function () {
    if ($(this).prop("disabled")) return;
    startAudioRecord($(this).closest(".audio-recorder"));
});
$(document).on("vclick", ".btn-rec-stop", function () {
    if ($(this).prop("disabled")) return;
    stopAudioRecord($(this).closest(".audio-recorder"));
});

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
    // Beste motak
    $("#soup-block").toggle(type === "soup");
    $("#join-block").toggle(type === "join");
    $("#classify-block").toggle(type === "classify");

    if (type === "multiple-choice") updateAnswerButtons();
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
        '<td style="width:8%"><p style="margin:0">2026<br/>2027</p></td>' +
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
    return '<a href="' + target + '" class="btn-back ui-btn ui-icon-arrow-l ui-btn-icon-left ui-mini ui-corner-all" data-transition="none" data-direction="reverse" data-i18n="' + label + '">' + t(label) + '</a>';
}

function nextBtn(next, label, icon) {
    return next
        ? '<a href="' + next + '" class="btn-next ui-btn ui-icon-' + (icon || "plus") + ' ui-btn-icon-right ui-mini ui-corner-all" data-transition="none" data-i18n="' + label + '">' + t(label) + '</a>'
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
                        userSettings.sbuid,
                        filename,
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
                 * 7. RESET INPUT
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

// Login eta Login-a mantentzeko

async function autoLogin_P() {

    try {

        if (!loadSession()) {

            console.log(
                "No saved local session"
            );

            return false;
        }

        const firebaseUid =
            await getCurrentFirebaseUid_P();

        const supabaseUid =
            await getCurrentSupabaseUid_P();

        if (!firebaseUid) {

            console.log(
                "Firebase session missing"
            );

            return false;
        }

        if (!supabaseUid) {

            console.log(
                "Supabase session missing"
            );

            return false;
        }

        const userData =
            await getUserInfoDB_P(
                firebaseUid
            );

        if (!userData) {

            console.log(
                "RTDB user not found"
            );

            return false;
        }

        userSettings.fbuid = firebaseUid;
        userSettings.sbuid = supabaseUid;
        userSettings.email = userData.email;
        userSettings.alias = userData.username;
        userSettings.app_role = userData.app_role;
        userSettings.hizkuntza = userData.hizkuntza;
        userSettings.pfp = userData.pfp || "pfp.jpeg";
        userSettings.lastLogin = new Date().toISOString();

        saveSession();

        console.log(
            "Auto-login successful"
        );

        return true;

    }
    catch(error) {

        console.error(
            "Auto-login failed",
            error
        );

        return false;

    }

}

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

async function logout_P() {
    
    await auth.signOut();
    await authSB.signOut();
    localStorage.removeItem(
        "fonkidsTeacherSettings"
    );

    userSettings = {

        fbuid: "",
        sbuid: "",
        alias: "",
        email: "",
        language: "",
        pfp: "pfp.jpeg"
    
    };

}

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


// PROFILAREN INFORMAZIOA ERAKUSTEN P10 eta P11-n!!

async function refreshProfilePages() {

    // ---------- TEXT ----------
    $("#user-name").text(userSettings.alias);
    $("#settings-username").text(userSettings.alias);

    $("#user-email").text(userSettings.email);
    $("#settings-email").text(userSettings.email);

    $("#user-fbuid").text(userSettings.fbuid);
    $("#user-sbuid").text(userSettings.sbuid);

    $("#user-role").text(userSettings.app_role);
    $("#user-language").text(userSettings.hizkuntza);


    $("#user-last-login").text(
        userSettings.lastLogin || "-"
    );

    // Actualizar los campos del perfil
    $("#new-username").val(userSettings.alias || "");

    // Mostrar el idioma guardado
    $("#lang-select").val(userSettings.hizkuntza || "eu");

    // ---------- AVATAR ----------
    try {

        const avatarUrl =
            await getAvatarUrl(
                userSettings.sbuid,
                "pfp.jpeg"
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

async function saveProfileAutomatically(changes) {
    try {
        if (!userSettings.fbuid) {
            throw new Error("No se ha encontrado el usuario.");
        }

        await updateUserDB_P(userSettings.fbuid, changes);

        saveSession();

        await refreshProfilePages();

        console.log("Perfil actualizado correctamente.");
    }
    catch (error) {
        console.error("Error al guardar el perfil:", error);
        alert("No se han podido guardar los cambios.");
    }
}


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
    async function () {

        try {

            const email = $("#login-email").val().trim();

            const password = $("#login-password").val();

            // FIREBASE LOGIN
            const firebaseUid =
                await signinFB_P(
                    email,
                    password
                );

            console.log(
                "Logged in:",
                firebaseUid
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

            let userData = await getUserInfoDB_P(firebaseUid);
            
            if(userData.app_role == "student"){
                alert("Ikasleentzako aplikazioa ez da hau! :(");

                $.mobile.changePage(
                    "#page-t-0"
                );

                return(false);
            }

            if (userData.app_role !== "teacher" && userData.app_role !== "student") {
            
                userData = {
                    username: userSettings.email.split("@")[0],
                    email: userSettings.email,
                    app_role: "teacher",
                    hizkuntza: "eu",
                    pfp: "pfp.jpeg",
                    role: "authenticated",
                    sbuid: supabaseUid,
                    createdAt: Date.now()
                };
            
                await insertNewUserDB_P(
                    firebaseUid,
                    userData
                );
            
                console.log(
                    "Created missing RTDB user:",
                    firebaseUid
                );
            }
        
            // LOCAL SESSION
            userSettings.fbuid = firebaseUid;
            userSettings.sbuid = supabaseUid;
            userSettings.email = userData.email;
            userSettings.alias = userData.username;
            userSettings.app_role = userData.app_role;
            userSettings.hizkuntza = userData.hizkuntza;
            userSettings.pfp = "pfp.jpeg";
            userSettings.lastLogin = new Date().toISOString();

            saveSession();
/*             alert(
                t("alert_fetched_data_sample")
                    .replace("{username}", userData.username)
                    .replace("{role}", userData.app_role)
            ); */

            $.mobile.changePage(
                "#page-t-1"
            );

        }
        catch(error) {

            console.error(error);

            alert(
                t("alert_login_failed") +
                "\n" +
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

            const email = $("#signup-email").val();
            const password = $("#signup-password").val();
            const alias =
                $("#signup-alias").val();

            // 1. FIREBASE AUTH
            const firebaseUid =
                await signupFB_P(
                    email,
                    password
                );

            console.log(
                "Firebase UID:",
                firebaseUid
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

            await insertNewUserDB_P(firebaseUid, {
                username:  alias,
                email:     email,
                app_role:  "teacher",
                hizkuntza: "eu",
                pfp:       "",
                role:      "authenticated",
                sbuid: supabaseUid,
                createdAt: Date.now()
            });

            // 3. LOCAL SESSION
            userSettings.fbuid = firebaseUid;
            userSettings.sbuid = supabaseUid;
            userSettings.email = email;
            userSettings.alias = alias;
            userSettings.pfp = "pfp.jpeg";
            userSettings.lastLogin = new Date().toISOString();

            saveSession();

            alert(t("account"));
            $.mobile.changePage("#page-t-1");

        }
        catch(error) {

            console.error(error);

            alert(
                t("alert_error") +
                "\n" +
                error.message
            );
        }

    }
);

// esta función si tenemos 4327894 grupos va a echar el freno madaleno porque estamos polleando los irakasleIDs uno a uno contra users en busca del username del irakasle
// baina oraingoz dana de #telekotzil

async function refreshTaldeak() {

    const taldeak = await getTaldeakDB_P();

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
            ' data-transition="none"' +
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
        
        btn.on("vclick", function() {
        
            console.log("Clicked group:", taldea);
            console.log("taldea.id:", taldea.id);
            userSettings.selectedGroup = taldea.id;
        
            saveSession();
        
            console.log(
                "Selected group:",
                taldea.id
            );
        
        });
        
        block.append(btn);

    }

}


async function refreshGalderak() {

    const activityId = userSettings.selectedActivity;

    // "Ariketak igo" botoia zirriborroetan bakarrik; argitaratutakoetan Gorde nahikoa da
    const isDraft =
        !!activityId &&
        activityId.startsWith("LOCAL_") &&
        P5_DRAFT &&
        P5_DRAFT.activityId === activityId;

    $("#publish-wrap").toggle(isDraft);

    await P5_discardUnsavedQuestion();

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
                .attr("data-transition", "none")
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




//Ikasle-zerrendak kudeatzeko
async function refreshIkasleak() {
    const groupId = userSettings.selectedGroup;
    const taldeak = await getTaldeakDB_P();

    const taldea =
        taldeak.find(
            t => t.id === groupId
        );

    const isOwner = taldea?.irakasleaId === userSettings.fbuid;

    console.log("Group owner:", isOwner);
    
    // Group name
    $("#group-title").prop("disabled", !isOwner);
    
    // Add students
    setEnabled($("#ikasle-gehitu"), isOwner);
    
    // Delete group
    setEnabled($("#delete-group"), isOwner);
    
    // Kick students
    setEnabled($(".kick-student"), isOwner);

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

    const block = $("#Student-list");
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
                    student.sbuid,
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
                student.sbuid,
                error
            );
        }

        //ikasle bat gehitu nahi dugunean ez dugu P8-ra joan nahi
        const href = userSettings.addMode ? "#" : "#page-t-7";

        const btn = $(

            '<a href="' + href + '"' +
            ' class="ui-btn ui-mini ui-btn-block ui-corner-all"' +
            ' data-transition="none"' +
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
            "vclick",
            async function() {
        
                if (userSettings.addMode) {
        
                    console.log("Adding student");
                    console.log(userSettings.selectedGroup);
                    console.log(student.id);
                    
                    console.log(
                        "selectedGroup:",
                        userSettings.selectedGroup
                    );
                    
                    console.log(
                        "student:",
                        student.id
                    );

                    await addStudentToGroupDB_P(
                        userSettings.selectedGroup,
                        student.id
                    );
                    
                    console.log("Student added");
                    await refreshIkasleak();
                    cancelAddMode();
                    saveSession();
                    return;
                }
        
                userSettings.selectedStudent = student.id;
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
        setEnabled(btn.find(".kick-student"), isOwner);
    }
    console.log(
        "Student list rendered."
    );
}

//Ikasle baten profila erakusteko osotasunean
async function refreshStudentProfile() {

    const studentId = userSettings.selectedStudent;

    if (!studentId)
        return;

    const student =
        await getUserInfoDB_P(
            studentId
        );

    $("#student-name").text(student.username || "-");
    $("#student-email").text(student.email || "-");
    $("#student-fbuid").text(student.fbuid || "-");
    $("#student-sbuid").text(student.sbuid || "-");
    $("#student-role").text(student.app_role || "-");
    $("#student-language").text(student.hizkuntza || "-");
    $("#student-last-login").text(student.lastLogin || "-");
    try {

        const avatarUrl =
            await getAvatarUrl(
                student.sbuid,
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
async function addStudentToGroupDB_P(groupId, studentId) {

    await dbRef
        .child("taldeak/" + groupId + "/kideak/" + studentId)
        .set(true);

}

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

$(document).on(
    "vclick",
    ".kick-student",
    async function(e) {

        e.preventDefault();
        e.stopPropagation();

        const studentId = $(this).data("student-id");
        const studentName = $(this).data("student-name");

        if (!confirm(studentName + " taldetik kendu?")) {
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
            alert(t("error_st"));
        }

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

// GALDERA EDITOREAREN KODEA

// ---------- Mota mapak (DB <-> UI) ----------
var P5_MOTA_TO_UI = {
	mp: "multiple-choice",
	lz: "soup",
	lt: "join",
	ah: "classify"
};

var P5_UI_TO_MOTA = {
    "multiple-choice": "mp",
    "soup": "lz",
    "join": "lt",
    "classify": "ah"
};

// Editorearen egoera
var P5 = {
	activityId: null,
	questionId: null,
	lang: "eu",
	versions: {}
};

var GALDERA_DEFAULT_CHAR = ".";


var P5_DRAFT = {
    activityId: null,
    izena: "",
    mota: "mp",
    galderak: {},
    currentQuestionId: null,
    createdAt: null
};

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

// Gordetu gabeko galdera berria: atzera egiten bada, hutsik badago ezabatzen da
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


// DBko enuntziatua audio-URL bat ote den begiratu
function P5_isAudioUrl(value) {
	return typeof value === "string" && /^https?:\/\//.test(value) &&
		/\.(mp3|m4a|mp4|wav|ogg|aac|webm)(\?.*)?$/i.test(value);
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

// Multimedia izena: {galderaId}_{hizkuntza}_{zer}.aac/.png
function P5_mediaPath(fileBase, ext) {
	return P5.questionId + "_" + P5.lang + "_" + fileBase + "." + ext;
}

// Grabagailu bat garbitu (existitzen den URLa erakutsi edo ezer ez)

function P5_setRecorderSrc($rec, url) {
    const $player = $rec.find(".rec-player");
    const player = $player[0];

    $rec.removeData("audioPath");

    if (url) {
        $rec.find(".rec-file-name").text("Audio existente");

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


// Grabaketa berria (lokala) Supabase-ra igo; bestela existitzen den URLa itzuli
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
                P5_text("error_question_not_found", { questionId: P5.questionId })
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





function P5_setRecorderVisibility($rec, isAudio) {
    if (isAudio) {
        $rec.find(".btn-rec-start, .btn-rec-stop").show();
    } else {
        $rec.find(".btn-rec-start, .btn-rec-stop").hide();
        $rec.find(".rec-player").hide();
    }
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
// Dekorazio translator-a
// Hau gero hizkuntzen konturako erabili daiteke ere, i18n string-a ematen badu eta ez testua zuzenean
// Baino cada cosa en su momento
// -Master oogway

function motaLabel(mota) {

    switch(mota) {

        case "mp":
            return "Multiple Choice";

        case "lz":
            return "Letra Zopa";

        case "lt":
            return "Lotu";

        case "ah":
            return "Klasifikazioa";

        default:
            return mota;
    }

}

// ---------- FORMULARIOTIK DB-ra ----------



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
        alert(P5_text("alert_no_correct_answer", { questionId: P5.questionId }));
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
            P5_text("alert_saved_locally", { questionId: P5.questionId, lang: lang })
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

// ---------- Gertaerak ----------

// Orria erakusten denean: Firebase-tik kargatu
$(document).on("pageshow", "#page-t-4", refreshGalderaEditor);

// Hurrengoa botoia = GORDE (P5-ean bakarrik)
$(document).on("vclick", ".btn-next", async function (e) {

	if ($.mobile.activePage.attr("id") !== "page-t-4") {
		return;
	}

	e.preventDefault();
	e.stopPropagation();

	try {

		const saved =
			await saveGalderaP5();

		if (saved) {
            P5_NEW = null;
			$.mobile.changePage("#page-t-3", { transition: "none" });
		}

	}
	catch (error) {
        console.error(t("alert_error_saving"), error);
    
        alert(
            t("alert_error_saving") +
            "\n" +
            (error && error.message ? error.message : "")
        );
    }
});

// Galdera osoa ezabatu (hizkuntza guztiak)
// ---------- EZABATZEA: galdera / ariketa osoa (Firebase + Supabase) ----------

// Mezuak: gakoa hizkuntza-fitxategian ez badago, testu lehenetsia erabiltzen da
function P5_msg(key, fallback) {
    const m = t(key);
    return (!m || m === key) ? fallback : m;
}

// Testu bat itzultzen du eta {izena} markatzaileak ordezkatzen ditu
// (maiuskulak berdin dio, eta agerraldi guztiak ordezkatzen dira).
function P5_text(key, vars) {
    let m = t(key);

    Object.keys(vars || {}).forEach(function (name) {
        let value = vars[name];

        // Zirriborroko ID-etatik denbora-zigilua kentzen da: g02-20261213-101500 -> g02
        if (name === "questionId") {
            value = String(value).replace(/-\d{8}-\d{6}$/, "");
        }

        m = m.replace(new RegExp("\\{" + name + "\\}", "gi"), function () {
            return String(value);
        });
    });

    return m;
}

// Supabase "multimedia" bucket-eko URL batetik fitxategiaren bidea ateratzen du (adib. A1/g01_eu_123.aac)
function P5_storagePathFromUrl(url) {
    if (typeof url !== "string") return null;

    const m = url.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/multimedia\/([^?#]+)/);
    if (!m) return null;

    try {
        return decodeURIComponent(m[1]);
    } catch (e) {
        return m[1];
    }
}

// Objektu baten barruko multimedia fitxategi guztien bideak biltzen ditu
function P5_collectMediaPaths(value, out) {
    out = out || new Set();

    if (typeof value === "string") {
        const path = P5_storagePathFromUrl(value);
        if (path) out.add(path);
    } else if (Array.isArray(value)) {
        value.forEach(function (v) { P5_collectMediaPaths(v, out); });
    } else if (value && typeof value === "object") {
        Object.keys(value).forEach(function (k) { P5_collectMediaPaths(value[k], out); });
    }

    return out;
}

// Fitxategiak Supabase-tik ezabatu. Huts egindakoen bideak itzultzen ditu.
async function P5_deleteStorageFiles(paths) {
    const failed = [];

    for (const path of paths) {
        try {
            await deleteFile("multimedia", path);
        } catch (error) {
            console.error("No se pudo eliminar el archivo:", path, error);
            failed.push(path);
        }
    }

    return failed;
}

// Galdera bat ezabatu (hizkuntza guztiak). Huts egin duten fitxategien zerrenda itzultzen du.
async function P5_deleteQuestion(activityId, questionId) {

    // Zirriborroa: ez dago ezer igota
    if (activityId.startsWith("LOCAL_")) {
        if (P5_DRAFT && P5_DRAFT.activityId === activityId) {
            delete P5_DRAFT.galderak[questionId];

            if (P5_DRAFT.currentQuestionId === questionId) {
                P5_DRAFT.currentQuestionId = null;
            }
        }
        return [];
    }

    // Argitaratutako ariketa: Firebase + Supabase
    const versions = await getGalderaDB_P(activityId, questionId);
    const activity = await getAriketaDB_P(activityId);

    // Ariketako beste galderek erabiltzen dituzten fitxategiak ez dira ezabatzen
    const usedByOthers = new Set();
    const questions = (activity && activity.galderak) || {};

    Object.keys(questions).forEach(function (id) {
        if (id !== questionId) P5_collectMediaPaths(questions[id], usedByOthers);
    });

    const paths = Array.from(P5_collectMediaPaths(versions))
        .filter(function (p) { return !usedByOthers.has(p); });

    await deleteGalderaDB_P(activityId, questionId);   // lehenengo datu-basea

    return await P5_deleteStorageFiles(paths);
}

// Ariketa osoa ezabatu. Huts egin duten fitxategien zerrenda itzultzen du.
async function P5_deleteExercise(activityId) {

    // Zirriborroa
    if (activityId.startsWith("LOCAL_")) {
        P5_DRAFT = {
            activityId: null,
            izena: "",
            mota: "mp",
            galderak: {},
            currentQuestionId: null,
            createdAt: null
        };
        return [];
    }

    // Argitaratutako ariketa: Firebase + Supabase
    const activity = await getAriketaDB_P(activityId);
    const paths = Array.from(P5_collectMediaPaths(activity || {}));

    await deleteAriketaDB_P(activityId);               // lehenengo datu-basea

    return await P5_deleteStorageFiles(paths);
}

var P5_deleting = false;

$(document).on("vclick", "#remove-question", async function (e) {
    e.preventDefault();
    e.stopPropagation();

    const activityId = P5.activityId || userSettings.selectedActivity;
    const questionId = P5.questionId;

    if (!activityId || !questionId || P5_deleting) return;

    if (!confirm(
        P5_text("confirm_delete_question", { questionId: questionId })
    )) {
        return;
    }

    P5_deleting = true;
    $.mobile.loading("show");

    try {
        const failed = await P5_deleteQuestion(activityId, questionId);

        P5_NEW = null;
        P5.questionId = null;
        P5.versions = {};
        userSettings.selectedQuestion = null;
        saveSession();

        if (failed.length) {
            alert(P5_msg("alert_delete_files_failed",
                         "Ezabatu da, baina fitxategi batzuk ez dira ezabatu / Eliminado, pero algunos archivos no se pudieron borrar"));
        }

        $.mobile.changePage("#page-t-3", { transition: "none" });

    } catch (error) {
        console.error("Error al eliminar la galdera:", error);

        alert(
            P5_msg(t("alert_delete_error")) +
            "\n" +
            (error && error.message ? error.message : "")
        );

    } finally {
        $.mobile.loading("hide");
        P5_deleting = false;
    }
});

$(document).on("vclick", "#btn-delete-exercise", async function (e) {
    e.preventDefault();
    e.stopPropagation();

    const activityId = userSettings.selectedActivity;

    if (!activityId || P5_deleting) return;

    const name = ($("#activity-title").val() || activityId).trim();

    if (!confirm(
        P5_msg("confirm_delete_exercise",
               "\"{name}\" ariketa ezabatu? / ¿Eliminar el ejercicio \"{name}\"?")
            .replace("{name}", name)
    )) {
        return;
    }

    P5_deleting = true;
    $.mobile.loading("show");

    try {
        const failed = await P5_deleteExercise(activityId);

        P5.activityId = null;
        P5.questionId = null;
        P5.versions = {};
        P5_NEW = null;

        userSettings.selectedActivity = null;
        userSettings.selectedQuestion = null;
        saveSession();

        alert(
            failed.length
                ? P5_msg("alert_delete_files_failed",
                         "Ezabatu da, baina fitxategi batzuk ez dira ezabatu / Eliminado, pero algunos archivos no se pudieron borrar")
                : P5_msg("alert_exercise_deleted",
                         "Ariketa ezabatu da / Ejercicio eliminado")
        );

        $.mobile.changePage("#page-t-2", { transition: "none" });

    } catch (error) {
        console.error("Error al eliminar el ejercicio:", error);

        alert(
            P5_msg("alert_delete_error", "Errorea ezabatzean / Error al eliminar") +
            "\n" +
            (error && error.message ? error.message : "")
        );
        
    } finally {
        $.mobile.loading("hide");
        P5_deleting = false;
    }
});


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
                { transition: "none" }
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
                transition: "none"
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
                P5_text("alert_question_not_completed", { questionId: questionId })
            );
            return;
        }
    
        if (!P5_hasStatement(version.enuntziatua)) {
            alert(
                P5_text("alert_missing_statement", { questionId: questionId })
            );
            return;
        }
    
        if (
            !Array.isArray(version.erantzunak) ||
            version.erantzunak.length === 0
        ) {
            alert(
                P5_text("alert_missing_answers", { questionId: questionId })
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
                    P5_text("alert_no_correct_answer", { questionId: questionId })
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