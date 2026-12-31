import { Request, Response } from "express";
import { SuccessResponse, SuccessMsgResponse } from "../../core/ApiResponse";
import { SecurityService } from "./security.service";
import { validateCreateCredential, validateUpdateCredential } from "./security.schema";

export class SecurityController {
  public static async createCredential(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const dto = validateCreateCredential(req.body);
    const credential = await SecurityService.createCredential(userId, dto);
    return new SuccessResponse("Credential card saved successfully", credential).send(res);
  }

  public static async getCredentials(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const search = req.query.search as string | undefined;
    const category = req.query.category as string | undefined;
    const credentials = await SecurityService.getCredentials(userId, search, category);
    return new SuccessResponse("Credentials fetched successfully", credentials).send(res);
  }

  public static async updateCredential(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const dto = validateUpdateCredential(req.body);
    const credential = await SecurityService.updateCredential(userId, id, dto);
    return new SuccessResponse("Credential card updated successfully", credential).send(res);
  }

  public static async deleteCredential(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    await SecurityService.deleteCredential(userId, id);
    return new SuccessMsgResponse("Credential card deleted successfully").send(res);
  }
}
