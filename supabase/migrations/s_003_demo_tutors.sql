-- s_003: DEMO DATA — 1 or 2 published tutors for every subject in public.subjects.
-- Run once in Supabase Dashboard -> SQL Editor. Safe to re-run (existing demo emails are skipped).
-- Accounts use the @tm-seed.demo domain and the password DemoTutor123!
-- Undo:  delete from auth.users where email like '%@tm-seed.demo';
do $$
declare
  first_names text[] := array['Ayesha','Ahmed','Fatima','Bilal','Hira','Usman','Sana','Hamza','Maryam','Ali',
    'Zainab','Omar','Iqra','Hassan','Mahnoor','Saad','Amna','Fahad','Rabia','Danish','Khadija','Talha',
    'Noor','Asad','Mehwish','Imran','Sidra','Junaid','Areeba','Faisal','Laiba','Haris','Komal','Shahzaib',
    'Anum','Waqas','Hafsa','Kamran','Aliza','Zeeshan'];
  last_names text[] := array['Khan','Ahmed','Malik','Sheikh','Qureshi','Butt','Chaudhry','Siddiqui','Raza',
    'Hussain','Javed','Iqbal','Mirza','Abbasi','Akhtar','Baig','Rana','Zaidi','Shah','Farooq','Nawaz',
    'Aslam','Tariq','Haider'];
  cities text[] := array['Islamabad','Lahore','Karachi','Rawalpindi','Peshawar','Faisalabad','Multan','Quetta'];
  s record; k int; uid uuid; fname text; lname text; tcity text; mail text; lv text[];
  yrs int; tmode teaching_mode;
begin
  for s in select id, name from public.subjects order by id loop
    for k in 1 .. (1 + s.id % 2) loop
      fname := first_names[1 + (s.id * 7 + k * 13) % array_length(first_names, 1)];
      lname := last_names[1 + (s.id * 5 + k * 3) % array_length(last_names, 1)];
      tcity := cities[1 + (s.id + k * 3) % array_length(cities, 1)];
      mail  := lower(fname || '.' || lname || '.' || s.id || k) || '@tm-seed.demo';
      continue when exists (select 1 from auth.users where email = mail);

      uid := gen_random_uuid();
      insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change)
      values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail,
        extensions.crypt('DemoTutor123!', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}',
        jsonb_build_object('role', 'tutor', 'full_name', fname || ' ' || lname, 'country', 'Pakistan', 'city', tcity),
        now(), now(), '', '', '', '');
      insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (gen_random_uuid(), uid, uid::text,
        jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true), 'email', now(), now(), now());
      -- the on_auth_user_created trigger has now created the profiles, tutor_profiles and verifications rows

      select coalesce(array_agg(distinct g.lvl), array['matric', 'o_level']) into lv
        from (values
          ('o_level', array['Mathematics','Additional Mathematics','Physics','Chemistry','Biology','English Language','English Literature','Urdu','Islamiyat','Pakistan Studies','Computer Science','Economics','Accounting','Business Studies','Commerce','Sociology','Statistics','Environmental Management','Global Perspectives','Travel & Tourism','Art & Design','Arabic','French','German','Chinese','History','Geography','Combined Science','Information & Communication Technology']),
          ('a_level', array['Mathematics','Further Mathematics','Physics','Chemistry','Biology','Computer Science','Information Technology','Economics','Accounting','Business Studies','Psychology','Sociology','Law','English Language','English Literature','General Paper','Thinking Skills','History','Geography','Media Studies','Urdu','Arabic','French','Art & Design','Marine Science','Environmental Management','Global Perspectives','Statistics']),
          ('matric', array['Mathematics','General Mathematics','Physics','Chemistry','Biology','Computer Science','English','Urdu','Islamiyat','Pakistan Studies','Tarjuma-tul-Quran','General Science','Education','Civics','Home Economics','Health & Physical Education','Economics','Geography','History','Arabic','Persian','Punjabi','Sindhi','Pashto','Art & Design','Food & Nutrition']),
          ('intermediate', array['Mathematics','Physics','Chemistry','Biology','Computer Science','Statistics','Economics','English','Urdu','Islamiyat','Pakistan Studies','Tarjuma-tul-Quran','Principles of Accounting','Principles of Economics','Principles of Commerce','Business Mathematics','Business Statistics','Banking','Psychology','Sociology','Education','Civics','Political Science','Philosophy','History','Geography','Library Science','Health & Physical Education','Fine Arts','Persian','Punjabi','Arabic']),
          ('undergraduate', array['Calculus','Linear Algebra','Discrete Mathematics','Differential Equations','Probability & Statistics','Numerical Analysis','Programming Fundamentals','Object-Oriented Programming','Data Structures & Algorithms','Database Systems','Operating Systems','Computer Networks','Software Engineering','Theory of Automata','Compiler Construction','Computer Architecture','Digital Logic Design','Artificial Intelligence','Machine Learning','Data Science','Web Development','Mobile App Development','Cyber Security','Cloud Computing','Electrical Circuits','Electronics','Signals & Systems','Control Systems','Thermodynamics','Fluid Mechanics','Engineering Mechanics','Engineering Drawing','Financial Accounting','Cost Accounting','Managerial Accounting','Corporate Finance','Microeconomics','Macroeconomics','Econometrics','Marketing','Human Resource Management','Business Communication','Organic Chemistry','Biochemistry','Microbiology','Anatomy','Physiology','Pharmacology','Law','International Relations','Mass Communication','Linguistics','English Literature','Psychology']),
          ('professional', array['MDCAT Preparation','ECAT Preparation','NUST NET Preparation','LUMS LCAT Preparation','NTS / GAT Preparation','SAT Preparation','IELTS Preparation','TOEFL Preparation','PTE Preparation','Duolingo English Test','GRE Preparation','GMAT Preparation','CSS Preparation','PPSC / FPSC Preparation','ACCA','CA (ICAP)','Spoken English','Quran & Tajweed','Turkish','Korean','Japanese','Spanish','Programming','Graphic Design','Digital Marketing','Video Editing','Microsoft Office','Public Speaking','Creative Writing','Calligraphy','Music','Chess'])
        ) as g(lvl, names)
       where s.name = any(g.names);

      yrs   := 2 + (s.id * 3 + k * 5) % 13;
      tmode := (array['online', 'both', 'in_person'])[1 + (s.id + k) % 3]::teaching_mode;

      update public.tutor_profiles set
        headline = case when k = 1
          then s.name || ' tutor — clear concepts and exam-focused practice'
          else s.name || ' made simple: past papers, notes and weekly feedback' end,
        bio = 'Assalam o Alaikum! I am ' || fname || ', a ' || s.name || ' tutor from ' || tcity || ' with '
              || yrs || ' years of teaching experience. I start every student with a short assessment, '
              || 'then plan lessons around their syllabus and exam dates. Expect clear explanations, '
              || 'worked examples, regular practice and honest progress updates for students and parents.',
        experience_years = yrs,
        hourly_fee = 1500 + ((s.id * 3 + k * 7) % 8) * 500,
        currency = 'PKR',
        levels = lv,
        teaching_mode = tmode,
        country = 'Pakistan',
        city = tcity,
        service_area = case when tmode = 'online' then null else tcity || ' and nearby areas' end,
        is_published = true
      where tutor_id = uid;

      insert into public.tutor_subjects (tutor_id, subject_id) values (uid, s.id);

      if k = 1 then   -- weekday evenings, Monday to Friday
        insert into public.availability_slots (tutor_id, day_of_week, start_time, end_time)
        select uid, d, '16:00', '20:00' from generate_series(1, 5) d;
      else            -- weekends plus Tuesday/Thursday nights
        insert into public.availability_slots (tutor_id, day_of_week, start_time, end_time)
        values (uid, 6, '10:00', '14:00'), (uid, 0, '10:00', '14:00'),
               (uid, 2, '18:00', '21:00'), (uid, 4, '18:00', '21:00');
      end if;
    end loop;
  end loop;
end $$;

-- Check: select count(*) from public.tutor_directory;
--        select s.name, count(ts.tutor_id) from public.subjects s
--          left join public.tutor_subjects ts on ts.subject_id = s.id group by s.name order by 2, 1;
