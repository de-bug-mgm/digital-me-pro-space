import { defineCollection, z } from 'astro:content';
import { file } from 'astro/loaders';

const resumeCollection = defineCollection({
  loader: file('data/resume.json'),
  schema: z.object({
    basics: z.object({
      name: z.string(),
      title: z.string(),
      shortBio: z.string(),
      location: z.string().optional(),
      links: z.object({
        github: z.string().url(),
        linkedin: z.string().url(),
        email: z.string().email(),
      }),
    }),
    skills: z.object({
      categories: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          icon: z.string().optional().default('ph-stack'),
          items: z.array(z.string()),
        })
      ),
    }),
    experience: z.array(
      z.object({
        company: z.string(),
        location: z.string().optional(),
        role: z.string(),
        period: z.string(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        project: z.string().optional(),
        highlights: z.array(z.string()),
        journeyHighlights: z.array(z.string()).optional(),
        milestones: z
          .array(
            z.object({
              date: z.string(),
              text: z.string(),
            })
          )
          .optional()
          .default([]),
        skillsLearned: z.array(z.string()).optional().default([]),
      })
    ),
    education: z
      .array(
        z.object({
          degree: z.string(),
          institution: z.string(),
          location: z.string().optional(),
          period: z.string(),
        })
      )
      .optional()
      .default([]),
    projects: z.array(
      z.object({
        title: z.string(),
        description: z.string(),
        tags: z.array(z.string()),
        link: z.string().url(),
      })
    ),
  }),
});

export const collections = {
  resume: resumeCollection,
};