export function buildRecommendations(profile, universities) {
  return universities
    .map((university) => scoreUniversity(profile, university))
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 4);
}

function scoreUniversity(profile, university) {
  let score = 20;
  const reasons = [];

  const preferredSpec = (profile.preferredSpecialization || "").trim().toLowerCase();
  const preferredCity = (profile.city || "").trim().toLowerCase();
  const preferredLang = (profile.preferredLanguage || "").trim().toLowerCase();
  const budget = Number(profile.budgetUsdPerYear || 0);
  const examScore = Number(profile.examScore || 0);

  if (preferredSpec) {
    const specializationMatch = university.specializations.some((spec) =>
      spec.toLowerCase().includes(preferredSpec)
    );

    if (specializationMatch) {
      score += 28;
      reasons.push("Specialization matches your preference");
    }
  }

  if (preferredCity && university.city.toLowerCase() === preferredCity) {
    score += 18;
    reasons.push("Located in your preferred city");
  }

  if (preferredLang && university.languages.some((lang) => lang.toLowerCase() === preferredLang)) {
    score += 14;
    reasons.push("Supports your preferred study language");
  }

  if (budget > 0) {
    if (university.tuitionUsdPerYear <= budget) {
      score += 16;
      reasons.push("Tuition fits your budget");
    } else {
      score -= Math.min(12, Math.round((university.tuitionUsdPerYear - budget) / 400));
    }
  }

  if (examScore > 0) {
    if (examScore >= university.minScore) {
      score += 20;
      reasons.push("Your exam score meets the typical threshold");
    } else {
      const gap = university.minScore - examScore;
      score -= Math.min(15, Math.round(gap / 2));
      reasons.push(`Score gap is about ${gap} points`);
    }
  }

  const normalized = Math.max(0, Math.min(100, score));

  return {
    universityId: university.id,
    universityName: university.name,
    city: university.city,
    minScore: university.minScore,
    tuitionUsdPerYear: university.tuitionUsdPerYear,
    matchScore: normalized,
    reasons
  };
}
