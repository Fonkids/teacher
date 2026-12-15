//Gordetako login sesio bat erabiltzen saiatzeko.
//Ezin badu, eskuzko login-a egitea eskatuko du.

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

//Gailuan sesio informazioa gorde
function saveSession() {

    localStorage.setItem(
        "fonkidsTeacherSettings",
        JSON.stringify(userSettings)
    );
}

//Gailuan kargatutako fitxategia ireki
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