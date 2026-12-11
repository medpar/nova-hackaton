# Nova Recruiter MCP: tool reference

Every tool the Nova Recruiter MCP server exposes, for agents deciding what to call. It was checked on our staging account on Fri 11 Dec 2026 from Claude Code. In Claude Code the tools are named `mcp__nova-recruiter__<tool>` and load on demand through ToolSearch.

**Tool count: 165.** Search, profiles and company profiles are what a networking product needs. The rest is a recruiter's ATS, CRM and outreach suite.

**Type key:**
- **R**: read only.
- **W**: writes data in our Nova account.
- **S**: sends something to a real person or makes something public. Never call it without a human asking for that specific action.
- **$**: spends outreach credits.

## Read this first

- **Searching and reading profiles is free.** Credits stayed at 300 after 2 search runs, 1 `profile_get` and 5 `profile_details` calls. Only `contact_reveal` and campaigns starting candidates spend credits.
- **`search_execute` blocks for about 70–100 s** and returns page 1; there's nothing to poll. Precompute the searches the demo uses.
- **Search totals cap at 500.** A broad search returned 500 results, a refined one 403.
- **Staging profiles are anonymised:** `anon-…` slugs, first name plus last initial, stock photos. Careers, companies and descriptions are realistic.
- **Only the NOVA provider is connected.** LinkedIn and Email are not, so outreach can only go out through Nova.
- **Authentication:** the MCP URL accepts only the OAuth token from the "Allow" sign-in. `NOVA_API_KEY` gets a 401 there with every scheme we tried (Bearer, Basic, `ApiKey`, `x-api-key`).
- **Side effects hidden in calls that sound read-only:**
  - `conversation_messages` marks the conversation as read.
  - `ats_pipeline_template_list` creates a default template on first use.
  - `shortlist_add_profiles` starts any running campaign fed by that shortlist.

## Search and sourcing (10)

| Tool | What it does | Type |
|---|---|---|
| `agent_search_criteria` | Turns plain-language text into search criteria. The first call creates a draft search and returns `searchId`; later calls with that `searchId` refine it and remember the earlier turns. | W |
| `search_create` | Creates a saved search from criteria you already have (`title`, `searchCriteria`). | W |
| `search_update` | Changes a search's title, description or criteria. Doesn't re-run it. | W |
| `search_execute` | Runs a search and returns page 1 (`limit` up to 200, `sort`). Synchronous. | W |
| `search_results` | Pages through the results (`limit` up to 200, `offset`). Sorts by `relevance`, `bestMatch`, `bestTalentScore` or `novasFirst`; can filter on `isOpenToWork`. | R |
| `search_get` | One search and its criteria. | R |
| `search_list` | All searches the user can see. | R |
| `search_share` | Sets a search's visibility (public or private) and its members. | W |
| `search_delete` | Archives a search. | W |
| `taxonomy_get` | Allowed filter values. Paths: `location`, `experience/roles`, `experience/industries`, `experience/companies` (with LinkedIn company id), `education/institutions`, `education/fields`, `education/degrees`, `keywords`, `languages`. | R |

### How to run a search

1. Call `agent_search_criteria` with the text. Its criteria **can't go straight into `search_update`**:
   - Convert `general.locations` from strings to `[{value}]`, or the call fails with `Expected object, received string at searchCriteria.general.locations[0]`.
   - Remove `general.searchName` and use it as the title.
2. Save the criteria with `search_update`, or create the search with `search_create`.
3. Run `search_execute`, then page with `search_results`.

**Criteria shape.** Required top-level keys: `general`, `roles`, `companies`, `languages`, `educations`; `{}` is accepted for any of them. Every filter has an importance of `MUST` (filters) or `NICE_TO_HAVE` (boosts ranking).

| Group | Fields |
|---|---|
| general | `keywords` (`must` / `niceToHave` hold `groups` of AND/OR values, each value with optional `not`), `locations` `[{value, not?}]`, `locationRadius` (10–250 km), `totalExperience` (min/max years), `profileNames` |
| roles | `roles` `[{value, temporal: CURRENT, CURRENT_AND_PAST or PAST}]`, `timeInCurrentJob`, `employmentTypes` |
| companies | `companies` / `excludedCompanies` (with taxonomy `id`), `companySizes`, `businessModels` (B2B, B2C, B2G), `fundingRounds` (Seed … IPO, Acquired), `subindustries` (exact taxonomy names) |
| languages | `languages` `[{value, importance, minProficiency}]`, where proficiency runs from ELEMENTARY to NATIVE_OR_BILINGUAL |
| educations | `fieldsOfStudy`, `educationalInstitutions`, `excludedInstitutions`, `degreeTypes` (PhD, MBA, Master, Bachelor), `graduationYear` |

**What a search result row holds:**
- Identity and links: `profileId`, `novaUrl`, `fullName`, `linkedinUrl`.
- Role and background: `title`, `headline`, `location`, `totalYearsOfExperience`, `latestExperience`, `latestEducation`.
- Scores: `matchPercentage`, `searchPercentage`, `novaPercentage`.
- Status: `isOpenToWork`, `isOpenToOpportunities`, `isNova`, `blacklist`.
- Lists: `shortlists`.

## Profiles and companies (6)

| Tool | What it does | Type |
|---|---|---|
| `profile_get` | Full profile: generated career summary, latest job (with `companyLinkedinUrl`) and education, estimated salary (USD range), match score and reasoning, ATS data, and whether each contact detail is revealed. It never returns the contact values. | R |
| `profile_details` | One paged list per call: `experiences`, `educations`, `skills`, `languages` or `searches`. | R |
| `profile_notes` | The team's notes on a profile. | R |
| `profile_note_create` | Adds a note to a profile. | W |
| `profile_audiences` | Which campaigns a profile is in. | R |
| `company_profile_get` | Company name, website, tagline, industry, size, LinkedIn headcount and overview. Takes a LinkedIn URL, slug or id, not a name. | R |

## Contact details (3)

| Tool | What it does | Type |
|---|---|---|
| `contact_reveal` | Reveals one personal email, work email or phone number. Asynchronous: it returns a `requestId`. Charged unless the company already has the detail. | $ |
| `contact_reveal_status` | Polls a reveal: `SEARCHING`, `FOUND`, `NOT_FOUND` or `FAILED`. | R |
| `contact_create` | Sends a LinkedIn or email contact request to a candidate. | S |

## Shortlists (10)

| Tool | What it does | Type |
|---|---|---|
| `shortlist_list` | Shortlists the user can see. | R |
| `shortlist_get` | One shortlist. | R |
| `shortlist_profiles` | The profiles in a shortlist. | R |
| `shortlist_create` | Creates a shortlist. | W |
| `shortlist_update` | Renames a shortlist. | W |
| `shortlist_share` | Sets a shortlist's visibility and members. | W |
| `shortlist_add_profiles` | Adds profiles, optionally with a 0–100 match score and reasoning each. Starts any running campaign fed by the list. | W, can trigger S |
| `shortlist_move_profiles` | Moves or reorders profiles; can attach scores. | W |
| `shortlist_remove_profiles` | Removes profiles and stops their running campaigns. | W |
| `shortlist_delete` | Deletes a shortlist. | W |

## Campaigns: outreach sequences (23)

The flow is: `campaign_create` (draft) → `campaign_preview_message` → `campaign_set_message` (returns the `previewToken`) → `campaign_launch`.

| Tool | What it does | Type |
|---|---|---|
| `campaign_list` | All campaigns. | R |
| `campaign_get` | One campaign. | R |
| `campaign_list_steps` | A campaign's sequence steps. | R |
| `campaign_audiences` | The shortlists that feed a campaign. | R |
| `campaign_candidate_messages` | The messages for one candidate. | R |
| `campaign_candidate_status` | Where one candidate is in the sequence. | R |
| `campaign_progress` | Progress across the campaign. | R |
| `campaign_priority_get` | The order in which campaigns get sending capacity. | R |
| `campaign_create` | Creates a draft. Channel order is LINKEDIN, EMAIL, INMAIL or NOVA first; language is required. Job description, tone, highlights, salary and call to action are optional. | W |
| `campaign_settings` | Changes campaign settings. | W |
| `campaign_update` | Changes name, start date and timezone. | W |
| `campaign_preview_message` | AI-drafts one step's message without saving it. | R |
| `campaign_set_message` | Saves a step's message and returns the `previewToken`. | W |
| `campaign_set_candidate_messages` | Sets custom messages for one candidate. | W |
| `campaign_reset_candidate_messages` | Restores one candidate's messages to the step defaults. | W |
| `campaign_set_step_enabled` | Turns a step on or off. | W |
| `campaign_add_shortlists` | Adds shortlists as the campaign's audience. | W |
| `campaign_remove_shortlists` | Removes shortlists from the audience. | W |
| `campaign_priority_set` | Sets the campaign order. | W |
| `campaign_share` | Sets a campaign's visibility and members. | W |
| `campaign_launch` | Starts real outreach. Needs the `previewToken`. | S, $ |
| `campaign_pause_resume` | Pauses, resumes, finishes or reactivates a campaign. | S |
| `campaign_delete` | Deletes a campaign. | W |

## Conversations: inbox (8)

| Tool | What it does | Type |
|---|---|---|
| `conversation_list` | The inbox. | R |
| `conversation_get` | One conversation. | R |
| `conversation_threads` | A conversation's threads. | R |
| `conversation_messages` | Reads the messages, and **marks the conversation as read**. | R, side effect |
| `conversation_mark_unread` | Marks a conversation as unread. | W |
| `conversation_send_message` | Sends a message. | S |
| `conversation_edit_message` | Edits a sent message. | S |
| `conversation_delete_message` | Deletes a message. | S |

## ATS: applicant tracking (49)

| Tool | What it does | Type |
|---|---|---|
| `ats_list_accounts` | ATS account connections. | R |
| `ats_get_account` | One ATS account. | R |
| `ats_job_list` | Jobs. | R |
| `ats_job_get` | One job. | R |
| `ats_job_notifications` | Notifications for a job. | R |
| `ats_job_notifications_mark_read` | Marks a job's notifications as read. | W |
| `ats_job_create` | Creates a draft job. | W |
| `ats_job_update` | Edits a job. | W |
| `ats_job_phase_add` | Adds a pipeline phase to a job. | W |
| `ats_job_transition` | Publishes, closes, reopens or archives a job. Publishing makes it public. | W, S on publish |
| `ats_project_list` | Projects (client companies). | R |
| `ats_project_create` | Creates a project. | W |
| `ats_candidate_list` | Candidates, filtered by job, status, tags, shortlist, campaign, open to work or free text. | R |
| `ats_candidate_get` | One candidate. | R |
| `ats_candidate_duplicates` | Possible duplicates of a candidate. | R |
| `ats_candidate_notes` | A candidate's notes. | R |
| `ats_candidate_tags` | The available tags. | R |
| `ats_candidate_create` | Creates a candidate, merging into an existing one with the same email or LinkedIn URL. | W |
| `ats_candidate_import` | Imports candidates from CSV, up to 200 rows. Same merge rule. | W |
| `ats_candidate_add_to_job` | Adds candidates to a job. Sources: MANUAL, SELECT_EXISTING, CSV, LINKEDIN, SHORTLIST, CAMPAIGN. | W |
| `ats_candidate_file_upload` | Uploads a file (such as a CV) to a candidate. | W |
| `ats_candidate_note_create` | Adds a note to a candidate. | W |
| `ats_candidate_note_update` | Edits a note. | W |
| `ats_candidate_note_delete` | Deletes a note. | W |
| `ats_candidate_tags_assign` | Assigns tags to a candidate. | W |
| `ats_candidate_merge_preview` | Previews merging two candidates. | R |
| `ats_candidate_merge` | Merges two candidates. Cannot be undone. | W |
| `ats_application_transition` | Moves an application to another phase; can send a rejection email. | W, S with email |
| `ats_application_bulk_transition` | The same for up to 200 applications. | W, S with email |
| `ats_application_stop_sequences` | Stops the campaigns running on an application. | W |
| `ats_pipeline_get` | A job's kanban board (200 cards max). | R |
| `ats_pipeline_summary` | Counts per pipeline phase. | R |
| `ats_pipeline_template_list` | Pipeline templates. Creates a default one on first use. | R, side effect |
| `ats_pipeline_template_create` | Creates a template. | W |
| `ats_pipeline_template_update` | Edits a template. | W |
| `ats_pipeline_template_archive` | Archives a template. | W |
| `ats_pipeline_template_unarchive` | Restores an archived template. | W |
| `ats_pipeline_template_delete` | Deletes a template. | W |
| `ats_analytics_summary` | Hiring funnel, conversion rates and times to hire. | R |
| `ats_analytics_breakdown` | The same broken down by month, origin, owner, project, job, or owner and month. | R |
| `ats_analytics_history` | Analytics over time. | R |
| `ats_email_template_list` | Email templates. | R |
| `ats_email_template_get` | One template. | R |
| `ats_email_template_create` | Creates a template. | W |
| `ats_email_template_update` | Edits a template. | W |
| `ats_email_template_duplicate` | Copies a template. | W |
| `ats_email_template_delete` | Deletes a template. | W |
| `ats_rejection_email_senders` | Who rejection emails can be sent from. | R |
| `ats_rejection_email_preview` | Previews a rejection email and returns a confirmation token. | R |

## CRM: sales (39)

A CRM company is the same record as an ATS project. Logging an activity only records it; nothing is sent.

| Tool | What it does | Type |
|---|---|---|
| `crm_company_list` | Companies. | R |
| `crm_company_get` | One company. | R |
| `crm_company_archive_preview` | Shows what archiving a company would affect. | R |
| `crm_company_create` | Creates a company. | W |
| `crm_company_update` | Edits a company. | W |
| `crm_company_archive` | Archives a company. | W |
| `crm_company_unarchive` | Restores a company. | W |
| `crm_contact_list` | Contacts (people at client companies). | R |
| `crm_contact_get` | One contact. | R |
| `crm_contact_check_keys` | Checks whether an email or LinkedIn URL already belongs to a contact. | R |
| `crm_contact_create` | Creates a contact. | W |
| `crm_contact_update` | Edits a contact. | W |
| `crm_contact_archive` | Archives a contact. | W |
| `crm_contact_unarchive` | Restores a contact. | W |
| `crm_deal_list` | Deals, with totals and weighted value. | R |
| `crm_deal_get` | One deal. | R |
| `crm_deal_create` | Creates a deal. | W |
| `crm_deal_update` | Edits a deal. | W |
| `crm_deal_move_stage` | Moves a deal to another stage. | W |
| `crm_deal_close` | Closes a deal as won or lost. | W |
| `crm_deal_reopen` | Reopens a closed deal. | W |
| `crm_deal_archive` | Archives a deal. | W |
| `crm_deal_unarchive` | Restores a deal. | W |
| `crm_deal_product_add` | Adds a product line to a deal. | W |
| `crm_deal_product_update` | Edits a product line. | W |
| `crm_deal_product_delete` | Removes a product line. | W |
| `crm_deal_attention_hide` | Hides a deal from the "needs attention" view. | W |
| `crm_deal_attention_unhide` | Shows it there again. | W |
| `crm_activity_list` | Activities. | R |
| `crm_activity_log` | Records an email, call, meeting, proposal, note, file or to-do. Sends nothing. | W |
| `crm_activity_update` | Edits an activity. | W |
| `crm_activity_mark_done` | Marks an activity as done. | W |
| `crm_activity_delete` | Deletes an activity. | W |
| `crm_activity_file_upload` | Attaches a file to an activity. | W |
| `crm_feed` | The activity feed. | R |
| `crm_tasks` | Open tasks. | R |
| `crm_notifications` | CRM notifications. | R |
| `crm_notifications_mark_read` | Marks CRM notifications as read. | W |
| `crm_presets` | Saved CRM presets. | R |

## Company context: employer briefs for outreach (10)

| Tool | What it does | Type |
|---|---|---|
| `company_context_list` | All company contexts. | R |
| `company_context_get` | One context. | R |
| `company_context_create` | Creates a context. | W |
| `company_context_update` | Edits a context. | W |
| `company_context_duplicate` | Copies a context. | W |
| `company_context_delete` | Deletes a context. | W |
| `company_context_autofill` | Researches the company on the web and overwrites the context. Slow. | W |
| `company_context_off_limits_list` | Companies whose people must not be contacted. | R |
| `company_context_off_limits_add` | Adds an off-limits company. | W |
| `company_context_off_limits_remove` | Removes an off-limits company. | W |

## Account and admin (7)

| Tool | What it does | Type |
|---|---|---|
| `credits_get` | Remaining outreach credits. | R |
| `provider_list` | Connected channels (EMAIL, LINKEDIN, NOVA) and their limits. | R |
| `provider_connect` | Connects a channel. | W |
| `provider_disconnect` | Disconnects a channel. | W |
| `teammate_search` | Finds teammates on the account. | R |
| `candidate_blacklist` | Blacklists a person: closes their applications and stops their campaigns. | W |
| `candidate_blacklist_remove` | Removes a person from the blacklist. | W |

## Errors seen

- `MCP error -32602: Input validation error: … Expected object, received string at searchCriteria.general.locations[0]`: raw agent criteria passed to `search_update`.
- `404 PRF40401: Profile not found`.
- `Company not found. Check the LinkedIn address, slug or id.`: `company_profile_get` was given a name.

## State of the staging account (11 Dec)

- 300 credits; only the NOVA provider connected.
- Search **3557** (private), "Product Managers Madrid Fintech (current, 5y+, EN, payments)", was created while exploring. Search 3554 is an empty draft.
- No shortlists, campaigns, conversations, or ATS or CRM records.
