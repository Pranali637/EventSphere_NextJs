the dependencies used for authentication are :

npm i next-auth@beta  (@ indicates beta version)
##next-auth	:Authentication library for Next.js	Handles login, logout and user sessions.

npm i bcryptjs
##bcryptjs :	Password hashing library	Converts passwords into secure hashes before storing them in PostgreSQL.

npm i zod
##zod :	Data validation library	Validates signup and login data, such as email format and password length.

npm i @prisma/client
##@prisma/client:	Database client library	Allows our application to perform database operations using TypeScript instead of writing SQL queries manually.
--@	- Indicates that this is a scoped npm package.
prisma	- The scope name (the organization or publisher).
client	- The actual package name inside that scope.

---devdependency:
npm i -D prisma
Prisma → Helps our application communicate with PostgreSQL.
-D → Installs a package as a development dependency(devdependency).

//Get-Location
//Get-content package.json

npm install @prisma/adapter-pg pg
@prisma/adapter-pg – connects Prisma Client to PostgreSQL through an adapter.
pg – the PostgreSQL driver for Node.js.

//pg -Node.js PostgreSQL driver. It handles communication with PostgreSQL.
@prisma/adapter-pg	-Connects Prisma Client to PostgreSQL using the pg driver.

It needs a database driver:-

Next.js application
|
Our application code
|
Prisma Client
|
ORM – handles database operations
|
PostgreSQL Driver (pg)
|
Communicates with PostgreSQL
|
PostgreSQL database
|
Stores our data

//Prisma Client is a library that allows our Next.js application to communicate with the database using JavaScript or TypeScript code instead of writing SQL queries manually.

//A migration is the process of applying changes to your database structure.

//Package	Connected to    used by	Purpose
@prisma/client	-Next.js application	Performs database operations
@prisma/adapter-pg	-Prisma Client + PostgreSQL driver Connects Prisma Client to the PostgreSQL driver
pg	-PostgreSQL	Node.js PostgreSQL driver

//after migration that command = npx prisma migrate dev --name init
it cretes tables in pgAdmin4 and also additional _prisma_migration for tracking changes ,It stores information about migrations that Prisma has applied

You ran npx prisma validate — this only checked whether your schema was valid. It did not create tables.
You ran npx prisma migrate dev --name init.
Prisma read your models, generated SQL commands and executed them in PostgreSQL.
PostgreSQL created the User and OrganizerRequest tables.
Prisma also created _prisma_migrations to track migration history.

//npx prisma generate:Prisma reads these models and generates code that allows TypeScript to interact with those database tables.

migrate dev → Creates database tables.
generate → Creates Prisma Client code to access those tables.
src/
└── lib/
    └── prisma.ts

that path is defined in schema.prisma file
//----------------------------------------------------------------- 
//--EventSphere authentication lifecycle
---Signup

SignupForm.tsx
|

signup/actions.ts
|
Validate → Check email → Hash password
|

Prisma → PostgreSQL
|
Create user with USER role
|

Login
|
LoginForm.tsx → login/actions.ts
|

Auth.js signIn("credentials")
|
Calls authorize() in auth.ts
|

Prisma finds user → bcrypt compares password
|
Auth.js JWT callback → Session cookie
|
Session callback exposes user ID and role
|

Dashboard
|
auth() retrieves session
|

Authorization
|
requireUser() / requireRole()
|

Logout
|
signOut() → Session cookie cleared
|
----------------------
//------a user must never become an organizer just by submitting a request. Only an admin can approve the request.
actions/organizer.ts – User-side backend.
OrganizerRequestForm.tsx – User-side frontend.
admin/organizer-requests/page.tsx – Admin frontend.
request-actions.ts – Admin backend.
