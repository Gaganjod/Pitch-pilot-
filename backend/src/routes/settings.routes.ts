import { Router } from 'express';
import prisma from '../utils/prisma';
import { logger } from '../utils/logger';
import { AuthenticatedRequest } from '../middleware/auth';
import { requirePaid } from '../middleware/paid';
import { GmailService } from '../services/gmail.service';
import { AIService } from '../services/ai.service';
import { getEffectiveDailyLimit, getSentEmailsInLast24Hours } from '../services/sending.engine';
import fs from 'fs';

const router = Router();

// Get settings
router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    let settings = await prisma.settings.findUnique({
      where: { id: userId },
    });

    // Auto-create settings if not found with Ultra Safe default (5m–15m) and 50 maxDailyLimit
    if (!settings) {
      settings = await prisma.settings.create({
        data: { id: userId, delayMin: 300, delayMax: 900, maxDailyLimit: 50 },
      });
    } else {
      let needsUpdate = false;
      const updateData: any = {};
      if (settings.delayMin <= 60 && settings.delayMax <= 180) {
        updateData.delayMin = 300;
        updateData.delayMax = 900;
        needsUpdate = true;
      }
      if (settings.maxDailyLimit > 200) {
        updateData.maxDailyLimit = 200;
        needsUpdate = true;
      }
      if (needsUpdate) {
        settings = await prisma.settings.update({
          where: { id: userId },
          data: updateData,
        });
      }
    }

    const { effectiveLimit, warmupWeek, isWarmup } = getEffectiveDailyLimit(settings);
    const sentInLast24h = await getSentEmailsInLast24Hours(userId);

    res.json({
      ...settings,
      quotaStats: {
        sentInLast24h,
        effectiveLimit,
        warmupWeek,
        isWarmup,
        remainingToday: Math.max(0, effectiveLimit - sentInLast24h),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve settings' });
  }
});

// Update settings
router.post('/', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const data = req.body;

    const existing = await prisma.settings.findUnique({ where: { id: userId } });

    // Handle warmup start date reset if warmup was previously disabled and is now enabled
    let warmupStartDate = existing?.warmupStartDate || new Date();
    if (data.resetWarmup || (data.enableWarmup && !existing?.enableWarmup)) {
      warmupStartDate = new Date();
    }

    const updated = await prisma.settings.upsert({
      where: { id: userId },
      update: {
        name: data.name ?? '',
        phone: data.phone ?? '',
        portfolio: data.portfolio ?? '',
        github: data.github ?? '',
        linkedin: data.linkedin ?? '',
        preferredRole: data.preferredRole ?? '',
        desiredSalary: data.desiredSalary ?? '',
        location: data.location ?? '',
        defaultResumeId: data.defaultResumeId ? Number(data.defaultResumeId) : null,
        customPrompt: data.customPrompt ?? '',
        delayMin: data.delayMin ? Number(data.delayMin) : 300,
        delayMax: data.delayMax ? Number(data.delayMax) : 900,
        maxDailyLimit: data.maxDailyLimit ? Math.min(200, Math.max(1, Number(data.maxDailyLimit))) : 50,
        enableWarmup: Boolean(data.enableWarmup),
        warmupStartLimit: data.warmupStartLimit ? Number(data.warmupStartLimit) : 5,
        warmupWeeklyIncrement: data.warmupWeeklyIncrement ? Number(data.warmupWeeklyIncrement) : 5,
        warmupStartDate: warmupStartDate,
        technicalFilter: data.technicalFilter ?? true,
        excludedEmails: data.excludedEmails !== undefined ? String(data.excludedEmails) : '',
      },
      create: {
        id: userId,
        name: data.name ?? '',
        phone: data.phone ?? '',
        portfolio: data.portfolio ?? '',
        github: data.github ?? '',
        linkedin: data.linkedin ?? '',
        preferredRole: data.preferredRole ?? '',
        desiredSalary: data.desiredSalary ?? '',
        location: data.location ?? '',
        defaultResumeId: data.defaultResumeId ? Number(data.defaultResumeId) : null,
        customPrompt: data.customPrompt ?? '',
        delayMin: data.delayMin ? Number(data.delayMin) : 300,
        delayMax: data.delayMax ? Number(data.delayMax) : 900,
        maxDailyLimit: data.maxDailyLimit ? Math.min(200, Math.max(1, Number(data.maxDailyLimit))) : 50,
        enableWarmup: Boolean(data.enableWarmup),
        warmupStartLimit: data.warmupStartLimit ? Number(data.warmupStartLimit) : 5,
        warmupWeeklyIncrement: data.warmupWeeklyIncrement ? Number(data.warmupWeeklyIncrement) : 5,
        warmupStartDate: warmupStartDate,
        technicalFilter: data.technicalFilter ?? true,
        excludedEmails: data.excludedEmails !== undefined ? String(data.excludedEmails) : '',
      },
    });

    const { effectiveLimit, warmupWeek, isWarmup } = getEffectiveDailyLimit(updated);
    const sentInLast24h = await getSentEmailsInLast24Hours(userId);

    await logger.info('API', 'Updated system settings successfully');
    res.json({
      ...updated,
      quotaStats: {
        sentInLast24h,
        effectiveLimit,
        warmupWeek,
        isWarmup,
        remainingToday: Math.max(0, effectiveLimit - sentInLast24h),
      },
    });
  } catch (error: any) {
    await logger.error('API', 'Failed to update settings', error);
    res.status(500).json({ error: error.message || 'Failed to update settings' });
  }
});

// Send direct test email
router.post('/send-test-email', requirePaid, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const { to, subject, body, resumeId } = req.body;

    if (!to || !subject || !body) {
      return res.status(400).json({ error: 'Recipient email, subject, and body are required.' });
    }

    let fileContent: string | undefined = undefined;
    let fileName: string | undefined = undefined;

    if (resumeId) {
      const resume = await prisma.resume.findFirst({
        where: { id: Number(resumeId), userId }
      });
      if (resume) {
        fileContent = resume.fileContent || undefined;
        if (!fileContent && resume.filePath && fs.existsSync(resume.filePath)) {
          try {
            fileContent = fs.readFileSync(resume.filePath).toString('base64');
          } catch (err) {
            console.error('Failed to read legacy local resume path:', err);
          }
        }
        fileName = `${resume.name}.pdf`;
      }
    }

    const messageId = await GmailService.sendEmail(
      userId,
      to,
      subject,
      body,
      fileContent,
      fileName
    );

    await logger.info('API', `Direct test email successfully sent to ${to} (Message ID: ${messageId})`);
    res.json({ success: true, messageId, message: 'Test email sent successfully!' });
  } catch (error: any) {
    await logger.error('API', `Failed to send direct test email to ${req.body?.to}`, error);
    res.status(500).json({ error: error.message || 'Failed to send test email.' });
  }
});

// AI Draft Generator for compose page
router.post('/draft-ai-email', requirePaid, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const { company, role, context } = req.body;
    
    const draft = await AIService.draftAIEmail(userId, company || '', role || '', context || '');
    res.json(draft);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to draft AI email' });
  }
});

export default router;
