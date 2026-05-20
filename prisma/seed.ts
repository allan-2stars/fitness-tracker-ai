import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const libraryExercises = [
  // BODYWEIGHT
  { name: "Push-ups", description: "Classic upper body exercise targeting chest, shoulders, and triceps.", category: "BODYWEIGHT", difficulty: "BEGINNER", imageGifUrl: "/exercises/pushups.gif" },
  { name: "Squats", description: "Fundamental lower body exercise. Keep chest up, back straight.", category: "BODYWEIGHT", difficulty: "BEGINNER", imageGifUrl: "/exercises/squats.gif" },
  { name: "Lunges", description: "Alternating forward lunges targeting quads, glutes, and hamstrings.", category: "BODYWEIGHT", difficulty: "BEGINNER", imageGifUrl: "/exercises/lunges.gif" },
  { name: "Plank", description: "Core stability hold. Keep body in a straight line from head to heels.", category: "BODYWEIGHT", difficulty: "BEGINNER", imageGifUrl: "/exercises/plank.gif" },
  { name: "Burpees", description: "Full body conditioning exercise. Squat, jump back to plank, jump forward, explode up.", category: "BODYWEIGHT", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/burpees.gif" },
  { name: "Mountain Climbers", description: "Cardio core exercise. Drive knees to chest alternating in plank position.", category: "BODYWEIGHT", difficulty: "BEGINNER", imageGifUrl: "/exercises/mountain-climbers.gif" },
  { name: "Jumping Jacks", description: "Classic cardio warm-up. Jump feet apart while raising arms overhead.", category: "BODYWEIGHT", difficulty: "BEGINNER", imageGifUrl: "/exercises/jumping-jacks.gif" },
  { name: "Pull-ups", description: "Upper body pulling exercise. Use a bar or doorway pull-up bar.", category: "BODYWEIGHT", difficulty: "ADVANCED", imageGifUrl: "/exercises/pullups.gif" },
  { name: "Dips", description: "Tricep and chest exercise using a chair or parallel bars.", category: "BODYWEIGHT", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/dips.gif" },
  { name: "Glute Bridges", description: "Lie on your back, knees bent, lift hips toward ceiling. Targets glutes.", category: "BODYWEIGHT", difficulty: "BEGINNER", imageGifUrl: "/exercises/glute-bridges.gif" },
  { name: "Bicycle Crunches", description: "Alternating elbow-to-knee crunches for obliques and full core.", category: "BODYWEIGHT", difficulty: "BEGINNER", imageGifUrl: "/exercises/bicycle-crunches.gif" },
  { name: "Tricep Dips", description: "Target the back of the arms using a stable chair or bench behind you.", category: "BODYWEIGHT", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/tricep-dips.gif" },

  // CARDIO
  { name: "High Knees", description: "Run in place driving knees up to hip level. Keep a quick pace.", category: "CARDIO", difficulty: "BEGINNER", imageGifUrl: "/exercises/high-knees.gif" },
  { name: "Jump Rope", description: "Simulated or real jump rope. Stay on the balls of your feet.", category: "CARDIO", difficulty: "BEGINNER", imageGifUrl: "/exercises/jump-rope.gif" },
  { name: "Butt Kicks", description: "Run in place kicking heels up to glutes. Good warm-up.", category: "CARDIO", difficulty: "BEGINNER", imageGifUrl: "/exercises/butt-kicks.gif" },
  { name: "Box Jumps", description: "Jump onto a sturdy box or step. Step down and repeat. Build explosive power.", category: "CARDIO", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/box-jumps.gif" },
  { name: "Skater Hops", description: "Lateral jumping mimicking speed skater motion. Great for agility.", category: "CARDIO", difficulty: "BEGINNER", imageGifUrl: "/exercises/skater-hops.gif" },
  { name: "Tuck Jumps", description: "Explosive vertical jump bringing knees to chest at peak.", category: "CARDIO", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/tuck-jumps.gif" },

  // STRENGTH
  { name: "Dumbbell Shoulder Press", description: "Press dumbbells overhead from shoulder height. Keep core braced.", category: "STRENGTH", difficulty: "BEGINNER", imageGifUrl: "/exercises/db-shoulder-press.gif" },
  { name: "Dumbbell Rows", description: "Bent-over row targeting back muscles. Pull dumbbell to hip, squeeze shoulder blade.", category: "STRENGTH", difficulty: "BEGINNER", imageGifUrl: "/exercises/db-rows.gif" },
  { name: "Goblet Squats", description: "Hold one dumbbell at chest, squat deep. Great for form practice.", category: "STRENGTH", difficulty: "BEGINNER", imageGifUrl: "/exercises/goblet-squats.gif" },
  { name: "Dumbbell Chest Press", description: "Floor or bench press with dumbbells. Targets chest and triceps.", category: "STRENGTH", difficulty: "BEGINNER", imageGifUrl: "/exercises/db-chest-press.gif" },
  { name: "Bicep Curls", description: "Standing dumbbell curls. Keep elbows pinned at sides.", category: "STRENGTH", difficulty: "BEGINNER", imageGifUrl: "/exercises/bicep-curls.gif" },
  { name: "Deadlifts", description: "Hinge at hips, keep back straight, lift dumbbells from floor. Full posterior chain.", category: "STRENGTH", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/deadlifts.gif" },
  { name: "Lateral Raises", description: "Raise dumbbells out to sides to shoulder height. Targets medial delts.", category: "STRENGTH", difficulty: "BEGINNER", imageGifUrl: "/exercises/lateral-raises.gif" },
  { name: "Overhead Tricep Extension", description: "Hold one dumbbell overhead, lower behind head, extend. Isolate triceps.", category: "STRENGTH", difficulty: "BEGINNER", imageGifUrl: "/exercises/tricep-extension.gif" },
  { name: "Romanian Deadlift", description: "Straight-leg deadlift variation focusing on hamstring stretch and contraction.", category: "STRENGTH", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/romanian-deadlift.gif" },
  { name: "Dumbbell Thrusters", description: "Combination of goblet squat into overhead press. Full body power move.", category: "STRENGTH", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/db-thrusters.gif" },

  // FLEXIBILITY
  { name: "Downward Dog", description: "Classic yoga pose. Hands and feet on floor, hips lifted, forming an inverted V.", category: "FLEXIBILITY", difficulty: "BEGINNER", imageGifUrl: "/exercises/downward-dog.gif" },
  { name: "Child's Pose", description: "Restorative yoga pose. Kneel and fold forward, arms extended or by sides.", category: "FLEXIBILITY", difficulty: "BEGINNER", imageGifUrl: "/exercises/childs-pose.gif" },
  { name: "Cat-Cow Stretch", description: "Alternating spinal flexion and extension on hands and knees. Great warm-up.", category: "FLEXIBILITY", difficulty: "BEGINNER", imageGifUrl: "/exercises/cat-cow.gif" },
  { name: "Hamstring Stretch", description: "Seated forward fold reaching for toes. Hold 30 seconds each stretch.", category: "FLEXIBILITY", difficulty: "BEGINNER", imageGifUrl: "/exercises/hamstring-stretch.gif" },
  { name: "Hip Flexor Stretch", description: "Kneeling lunge position, push hips forward. Hold 30 seconds per side.", category: "FLEXIBILITY", difficulty: "BEGINNER", imageGifUrl: "/exercises/hip-flexor-stretch.gif" },
  { name: "Shoulder Stretch", description: "Bring one arm across chest, hold with opposite hand. Hold 20 seconds.", category: "FLEXIBILITY", difficulty: "BEGINNER", imageGifUrl: "/exercises/shoulder-stretch.gif" },
  { name: "Pigeon Pose", description: "Yoga hip opener. Front leg bent across mat, back leg extended. Deep glute stretch.", category: "FLEXIBILITY", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/pigeon-pose.gif" },
  { name: "Cobra Stretch", description: "Lie face down, press hands into floor, lift chest. Opens front body.", category: "FLEXIBILITY", difficulty: "BEGINNER", imageGifUrl: "/exercises/cobra-stretch.gif" },

  // CORE
  { name: "Crunches", description: "Classic abdominal crunch. Lift shoulders off floor, squeeze at top.", category: "CORE", difficulty: "BEGINNER", imageGifUrl: "/exercises/crunches.gif" },
  { name: "Russian Twists", description: "Seated with knees bent, lean back slightly, twist torso side to side.", category: "CORE", difficulty: "BEGINNER", imageGifUrl: "/exercises/russian-twists.gif" },
  { name: "Leg Raises", description: "Lie flat, legs straight, raise to 90 degrees and lower with control.", category: "CORE", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/leg-raises.gif" },
  { name: "Dead Bug", description: "Lie on back, alternate extending opposite arm and leg. Core stabilization.", category: "CORE", difficulty: "BEGINNER", imageGifUrl: "/exercises/dead-bug.gif" },
  { name: "Side Plank", description: "Plank on one forearm, body stacked sideways. Hold 30+ seconds per side.", category: "CORE", difficulty: "INTERMEDIATE", imageGifUrl: "/exercises/side-plank.gif" },
  { name: "Flutter Kicks", description: "Lie on back, legs extended, alternate small fast kicks 6 inches off floor.", category: "CORE", difficulty: "BEGINNER", imageGifUrl: "/exercises/flutter-kicks.gif" },
  { name: "Superman Hold", description: "Lie face down, lift arms, chest, and legs off floor. Hold for time.", category: "CORE", difficulty: "BEGINNER", imageGifUrl: "/exercises/superman-hold.gif" },
  { name: "V-Ups", description: "Simultaneously lift upper body and legs to form a V. Touch toes at top.", category: "CORE", difficulty: "ADVANCED", imageGifUrl: "/exercises/v-ups.gif" },
];

async function main() {
  console.log("Seeding exercise library...");

  // Delete existing library exercises
  await prisma.exercise.deleteMany({ where: { isCustom: false } });

  for (const exercise of libraryExercises) {
    await prisma.exercise.create({
      data: exercise,
    });
  }

  console.log(`Seeded ${libraryExercises.length} exercises`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
