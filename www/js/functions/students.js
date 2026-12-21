//Talde baten ikasle-zerrendan bilatzeko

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

//Ikasle baten profila erakusteko osotasunean
async function refreshStudentProfile() {

    const studentId = userSettings.selectedStudent;

    if (!studentId)
        return;

    const student = await getUserInfoDB_P(studentId);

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