export default function Sidebar({
  user,
  isEditingProfile,
  setIsEditingProfile,
  profileDraft,
  setProfileDraft,
  handleAvatarChange,
  handleProfileDocUpload,
  saveProfile,
  getInitials,
  skillOptions,
  toggleSkillSelection,
  authMessage,
  authError
}) {
  if (!user) {
    return null;
  }

  return (
    <div
      id="profile-panel"
      className="mb-6 rounded-2xl border border-slate-100 bg-slate-50 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-base font-semibold text-brand-700">
            {(isEditingProfile ? profileDraft?.avatarDataUrl : user.avatarDataUrl) ? (
              <img
                src={isEditingProfile ? profileDraft?.avatarDataUrl : user.avatarDataUrl}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              getInitials(user.name)
            )}
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">Profile</p>
            <p className="text-sm font-semibold text-slate-900">{user.name}</p>
          </div>
        </div>
        <button
          onClick={() => setIsEditingProfile((prev) => !prev)}
          className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600"
        >
          {isEditingProfile ? "Close" : "Edit"}
        </button>
      </div>

      {user.role === "company" && (
        <p className="mt-3 text-xs font-semibold text-slate-400">
          You can edit only your company profile. Student profiles are read-only.
        </p>
      )}

      {isEditingProfile && profileDraft ? (
        <div className="mt-4 space-y-3 text-sm text-slate-600">
          <label className="block text-xs font-semibold text-slate-500">
            Upload photo
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
              id="profile-photo-upload"
            />
            <label
              htmlFor="profile-photo-upload"
              className="mt-2 block cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
            >
              Upload Photo
            </label>
          </label>

          <input
            type="text"
            value={profileDraft.name}
            onChange={(event) =>
              setProfileDraft((prev) => ({
                ...prev,
                name: event.target.value
              }))
            }
            placeholder="Full name"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
          />

          {user.role === "student" && (
            <>
              <input
                type="text"
                value={profileDraft.major}
                onChange={(event) =>
                  setProfileDraft((prev) => ({
                    ...prev,
                    major: event.target.value
                  }))
                }
                placeholder="Major"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
              />

              <label className="block text-xs font-semibold text-slate-500">
                GPA Document (PDF/Image)
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(event) =>
                    handleProfileDocUpload(event, "gpaDocumentDataUrl")
                  }
                  className="hidden"
                  id="profile-gpa-upload"
                />
                <label
                  htmlFor="profile-gpa-upload"
                  className="mt-2 block cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
                >
                  Upload GPA File
                </label>
                {profileDraft.gpaDocumentDataUrl && (
                  <span className="mt-2 block text-emerald-600">
                    GPA file selected
                  </span>
                )}
              </label>

              <label className="block text-xs font-semibold text-slate-500">
                Project Document (PDF/Image)
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(event) =>
                    handleProfileDocUpload(event, "projectDocumentDataUrl")
                  }
                  className="hidden"
                  id="profile-project-upload"
                />
                <label
                  htmlFor="profile-project-upload"
                  className="mt-2 block cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
                >
                  Upload Project File
                </label>
                {profileDraft.projectDocumentDataUrl && (
                  <span className="mt-2 block text-emerald-600">
                    Project file selected
                  </span>
                )}
              </label>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-500">
                  Select Skills
                </p>
                <select
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                  defaultValue=""
                  onChange={(event) => {
                    const skill = event.target.value;
                    if (!skill) return;
                    setProfileDraft((prev) => ({
                      ...prev,
                      selectedSkills: toggleSkillSelection(
                        prev.selectedSkills,
                        skill
                      )
                    }));
                    event.target.value = "";
                  }}
                >
                  <option value="">Choose a skill</option>
                  {skillOptions.map((skill) => (
                    <option key={skill} value={skill}>
                      {skill}
                    </option>
                  ))}
                </select>
                <div className="mt-3 flex flex-wrap gap-2">
                  {profileDraft.selectedSkills.length > 0 ? (
                    profileDraft.selectedSkills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() =>
                          setProfileDraft((prev) => ({
                            ...prev,
                            selectedSkills: prev.selectedSkills.filter(
                              (item) => item !== skill
                            )
                          }))
                        }
                        className="rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"
                      >
                        {skill} x
                      </button>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">
                      No skills selected yet.
                    </span>
                  )}
                </div>
              </div>
            </>
          )}

          {user.role === "company" && (
            <input
              type="text"
              value={profileDraft.companyName}
              onChange={(event) =>
                setProfileDraft((prev) => ({
                  ...prev,
                  companyName: event.target.value
                }))
              }
              placeholder="Company name"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
            />
          )}

          <input
            type="text"
            value={profileDraft.location}
            onChange={(event) =>
              setProfileDraft((prev) => ({
                ...prev,
                location: event.target.value
              }))
            }
            placeholder="Location"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
          />

          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { key: "linkedin", label: "LinkedIn" },
              { key: "github", label: "GitHub" },
              { key: "portfolio", label: "Portfolio" },
              { key: "behance", label: "Behance" },
              { key: "dribbble", label: "Dribbble" },
              { key: "x", label: "X" }
            ].map((link) => (
              <input
                key={link.key}
                type="url"
                placeholder={`${link.label} URL`}
                value={profileDraft.profileLinks[link.key]}
                onChange={(event) =>
                  setProfileDraft((prev) => ({
                    ...prev,
                    profileLinks: {
                      ...prev.profileLinks,
                      [link.key]: event.target.value
                    }
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
              />
            ))}
          </div>

          <button
            onClick={saveProfile}
            className="w-full rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Save profile
          </button>

          {authMessage && (
            <p className="text-xs font-semibold text-emerald-600">
              {authMessage}
            </p>
          )}
          {authError && (
            <p className="text-xs font-semibold text-rose-600">
              {authError}
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="mt-4 space-y-2 text-sm text-slate-600">
            <p>{user.email}</p>
            {user.role === "student" && (
              <p>{user.major || "Major not set"}</p>
            )}
            {user.role === "company" && (
              <p>{user.companyName || "Company not set"}</p>
            )}
            <p>{user.location || "Location not set"}</p>
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Portfolio Links
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-brand-600">
              {[
                { key: "linkedin", label: "LinkedIn" },
                { key: "github", label: "GitHub" },
                { key: "portfolio", label: "Portfolio" },
                { key: "behance", label: "Behance" },
                { key: "dribbble", label: "Dribbble" },
                { key: "x", label: "X" }
              ]
                .filter((link) => user.profileLinks?.[link.key])
                .map((link) => (
                  <a
                    key={link.key}
                    href={user.profileLinks?.[link.key]}
                    className="rounded-full border border-brand-100 bg-white px-2 py-1"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {link.label}
                  </a>
                ))}
              {!user.profileLinks ||
              Object.values(user.profileLinks || {}).every((value) => !value) ? (
                <span className="text-slate-400">No links added.</span>
              ) : null}
            </div>
          </div>

          {user.role === "student" && (
            <div className="mt-4 space-y-2 text-xs font-semibold text-brand-600">
              {user.gpaDocumentDataUrl && (
                <a
                  href={user.gpaDocumentDataUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex rounded-full border border-brand-100 bg-white px-2 py-1"
                >
                  GPA Document
                </a>
              )}
              {user.projectDocumentDataUrl && (
                <a
                  href={user.projectDocumentDataUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex rounded-full border border-brand-100 bg-white px-2 py-1"
                >
                  Project Document
                </a>
              )}
              {!user.gpaDocumentDataUrl && !user.projectDocumentDataUrl && (
                <span className="text-slate-400">No documents uploaded.</span>
              )}
              {user.selectedSkills?.length ? (
                <div className="flex flex-wrap gap-2 pt-2">
                  {user.selectedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-brand-100 bg-white px-2 py-1"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-400">No skills selected.</span>
              )}
              {profileDraft && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-700">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Update Academic Profile
                  </p>
                  <div className="space-y-3">
                    <div className="grid gap-2">
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(event) =>
                          handleProfileDocUpload(event, "gpaDocumentDataUrl")
                        }
                        className="hidden"
                        id="student-sidebar-gpa-upload"
                      />
                      <label
                        htmlFor="student-sidebar-gpa-upload"
                        className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
                      >
                        Upload GPA File
                      </label>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(event) =>
                          handleProfileDocUpload(event, "projectDocumentDataUrl")
                        }
                        className="hidden"
                        id="student-sidebar-project-upload"
                      />
                      <label
                        htmlFor="student-sidebar-project-upload"
                        className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
                      >
                        Upload Project File
                      </label>
                    </div>
                    <select
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                      defaultValue=""
                      onChange={(event) => {
                        const skill = event.target.value;
                        if (!skill) return;
                        setProfileDraft((prev) => ({
                          ...prev,
                          selectedSkills: toggleSkillSelection(
                            prev.selectedSkills,
                            skill
                          )
                        }));
                        event.target.value = "";
                      }}
                    >
                      <option value="">Select skill</option>
                      {skillOptions.map((skill) => (
                        <option key={skill} value={skill}>
                          {skill}
                        </option>
                      ))}
                    </select>
                    <div className="flex flex-wrap gap-2">
                      {profileDraft.selectedSkills?.length ? (
                        profileDraft.selectedSkills.map((skill) => (
                          <button
                            key={skill}
                            type="button"
                            onClick={() =>
                              setProfileDraft((prev) => ({
                                ...prev,
                                selectedSkills: prev.selectedSkills.filter(
                                  (item) => item !== skill
                                )
                              }))
                            }
                            className="rounded-full border border-brand-100 bg-white px-2 py-1 text-xs font-semibold text-brand-700"
                          >
                            {skill} x
                          </button>
                        ))
                      ) : (
                        <span className="text-slate-400">
                          No pending skill changes.
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={saveProfile}
                      className="w-full rounded-full bg-brand-600 px-3 py-2 text-xs font-semibold text-white"
                    >
                      Save Academic Changes
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
