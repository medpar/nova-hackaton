I want you to build the whole product: landing page, app, backend, and all the services needed.
* I will work on the AI screening interview and profiles briefing/resumes part, as well as the integrations with 11Labs, Claude and Nova MCP. Alonso will work in the 3D models, animations etc for the final demo.
* Use a clean, minimal and aesthetic
   * You can use Nova's accent color. For the UI/UX take the design system from 11Labs (very clean, white and light gray) and use it. Search for references and screenshots online and copy the same design system but adapted to our product. Light theme, english language
   * Use frontend-design skill and also use google's frontend skill: https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md
   * Avoid AI-slop UI UX: eyebrows everywhere, excessive badges, cards and texts everywhere, etc etc. Do not include typical AI slop frontend patterns. Every element and button should have purpose and serve for something. Every text should earn its space
   * Do not forget to make it delightful: use animations, micro interactions etc
   * To plan, design and redact all the scripts, texts, etc do not do them yourself. Use gemini neon extra high, you have it available on agy cli and the agy app on this macbook

For the app:
* Use 11labs voice agents.
  * You have 11labs cli with my account in the creator plan, and you can also control my brave browser if you need it
  * Use the most realistic and human english voice available. In the system prompt, search for good practices and tips to make it sound more natural, organic and human. For the configuration of all the parameters, search online for the best practices and combinations.
  * Design and create a format for the interviews (based on the Nova dataset), in order to make all the intervies coherent and robust. It should create a profile for each interviewed person. Search online and get inspiration from real interviews and tools as Mercor AI interviews
  * The interview for the demo should be very brief and quick (note we don't have much time)
  * The voice agent should be built using the 200 people dataset
* Create a good, polished UI UX for the interviews. Let me use both voice and text. Create an orb (very cool, animated like the 11labs ones) to represent the interviewing agent. Make it look like an standard call interface like google meet or teams.
* Also create an admin dashboard (different of what a standard user sees) to manage interviews, parameters, profiles, groups, matchmaking, etc etc. It should let use visualize, edit and configure everything
* Integrate the Nova Recruiter MCP in the app
* Design and build the workflow to get a user assignated to a new group, let them see the briefs of the rest of the members etc (this will be done in the 3D experience alonso is building)


* Note that we will prepare everything just for the Demo to be optimal. We want it to be robust and not depend on luck or the tools. 
   * For example, the matchmaking algorithm does not have to work perfectly, we will just pre arrange the room and the rest of the members of the group to do a prepared, polished demo. 
   * We will also prearrange what we will answer in the live screening interview for the system to put us in our fixed group.
   * We want the less friction possible for the demo. No need to implement login or anything like that in our app. Just our demo profile

* If you have any doubt, questions, or critical decision, ask me before proceeding. 
* Push when finished