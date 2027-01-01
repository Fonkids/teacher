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

    $("#new-username").val(
        userSettings.alias
    );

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