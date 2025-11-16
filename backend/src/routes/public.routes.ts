import { Router } from 'express';
import { AEEngine } from '../engines';
import { TranslationService } from '../services/TranslationService';

const router = Router();
const aeEngine = new AEEngine();
const translationService = new TranslationService();

/**
 * GET /credentials/:uuid
 * 
 * Public Verifiable Credentials page
 * As specified in Section 5.1
 * 
 * Returns W3C Verifiable Credential data for a diploma
 */
router.get('/credentials/:uuid', async (req, res) => {
  const { uuid } = req.params;

  try {
    const inventoryItem = await aeEngine.getArtifactByUUID(uuid);

    if (!inventoryItem) {
      return res.status(404).json({
        success: false,
        error: 'Credential not found'
      });
    }

    // Get translations for artifact name
    const artifactName = await translationService.getTranslation(
      'ArtifactDefinition',
      inventoryItem.artifact_id,
      'name',
      'en-US', // Default to English, or use Accept-Language
      inventoryItem.project_id
    );

    // Build W3C VC-compliant response
    const credential = {
      '@context': 'https://www.w3.org/ns/credentials/v2',
      id: `${process.env.PUBLIC_URL}/credentials/${uuid}`,
      type: ['VerifiableCredential', 'AchievementCredential'],
      issuer: process.env.PUBLIC_URL || 'https://thi-platform.com',
      issuanceDate: inventoryItem.received_at.toISOString(),
      credentialSubject: {
        name: inventoryItem.membership.user.full_name,
        achievement: {
          name: artifactName || inventoryItem.artifact.artifact_code,
          type: inventoryItem.artifact.type,
          rarity: inventoryItem.generated_rarity,
          mastery: inventoryItem.generated_mastery
        }
      },
      // TODO: Add cryptographic proof (digital signature)
      proof: {
        type: 'DataIntegrityProof',
        created: inventoryItem.received_at.toISOString(),
        verificationMethod: `${process.env.PUBLIC_URL}/keys/1`,
        proofPurpose: 'assertionMethod'
      }
    };

    // For HTML view (for browsers)
    if (req.accepts('html')) {
      return res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${artifactName || 'Verifiable Credential'}</title>
          <meta property="og:title" content="${artifactName}" />
          <meta property="og:type" content="website" />
          <script type="application/ld+json">
            ${JSON.stringify(credential, null, 2)}
          </script>
          <style>
            body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
            .credential { border: 2px solid #4CAF50; padding: 30px; border-radius: 10px; }
            .badge { display: inline-block; padding: 5px 15px; background: #4CAF50; color: white; border-radius: 20px; margin: 5px; }
            .mastery-etalon { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
            .mastery-master { background: gold; color: black; }
          </style>
        </head>
        <body>
          <div class="credential">
            <h1>🏆 ${artifactName || inventoryItem.artifact.artifact_code}</h1>
            <h2>Awarded to: ${inventoryItem.membership.user.full_name}</h2>
            <p><strong>Date Issued:</strong> ${new Date(inventoryItem.received_at).toLocaleDateString()}</p>
            <p><strong>Type:</strong> ${inventoryItem.artifact.type}</p>
            <p>
              <span class="badge">${inventoryItem.generated_rarity}</span>
              <span class="badge mastery-${inventoryItem.generated_mastery.toLowerCase()}">${inventoryItem.generated_mastery}</span>
            </p>
            <p><strong>Credential ID:</strong> ${uuid}</p>
            <hr/>
            <p><small>This is a verifiable credential issued by THI Platform. Verify authenticity at this URL.</small></p>
          </div>
        </body>
        </html>
      `);
    }

    // For JSON view (for APIs)
    res.json({
      success: true,
      data: credential
    });

  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;

