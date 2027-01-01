// group-management.js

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


//Ikasleak taldetik kanporatzeko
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

//Ikasle-zerrendak kudeatzeko funtzioa
//Firebase-tik lortutako arrayaren barruko JS Objektu bakoitzak ikasle datuak ditu.
//Objektu bakoitzari botoi bat sortzen dio eta botoiaren ebentuak lotzen ditu, ikasleen informazio zehatzagoa ikusteko.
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


//Ditugun talde guztien zerrenda erakusten du
//Zikina da, jabe irakaslearen ID-a independenteki polleatu behar delako
//Baina talde gutxi ditugunez bleh ¯\_(O‿O)_/¯

async function refreshTaldeak() {

    console.log("Refreshing talde zerrenda! :3");

    const taldeak = await getTaldeakDB_P();

    const block = $("#Student-group-list");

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