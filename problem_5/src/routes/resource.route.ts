import { Router, Request, Response } from 'express';
import { ResourceService } from '../services/resource.service';
import { ApiResponse } from '../types';
import { logger } from '../config/logging';
import { asyncHandler, validateDto, validateIdParam, validateUpdateNotEmpty } from '../middleware';
import { CreateResourceDto, UpdateResourceDto, QueryResourceDto } from '../dto';
import { ResourceResponse, PaginatedResourceResponse } from '../dto';

const createResourceRoutes = (resourceService: ResourceService): Router => {
  const router = Router();

  // CREATE - POST /api/resources
  router.post('/resources', 
    validateDto(CreateResourceDto, 'body'),
    asyncHandler(async (req: Request, res: Response) => {
      const resourceData = req.body as CreateResourceDto;
      
      logger.info('Creating new resource', { 
        name: resourceData.name, 
        category: resourceData.category 
      });

      const resourceResponse = await resourceService.createResource(resourceData);
      
      const response: ApiResponse<ResourceResponse> = {
        success: true,
        data: resourceResponse,
        message: 'Resource created successfully'
      };
      
      res.status(201).json(response);
    })
  );

  // READ - GET /api/resources (with filters and pagination)
  router.get('/resources',
    validateDto(QueryResourceDto, 'query'),
    asyncHandler(async (req: Request, res: Response) => {
      const queryParams = (req as any).validatedQuery as QueryResourceDto;

      logger.debug('Fetching resources with filters', { filters: queryParams });

      const paginatedResponse = await resourceService.getResources(queryParams);
      
      const response: ApiResponse<PaginatedResourceResponse> = {
        success: true,
        data: paginatedResponse
      };
      
      res.json(response);
    })
  );

  // READ - GET /api/resources/:id
  router.get('/resources/:id', 
    validateIdParam(),
    asyncHandler(async (req: Request, res: Response) => {
      const id = parseInt(req.params.id);
      
      logger.debug('Fetching resource by ID', { id });

      const resourceResponse = await resourceService.getResourceById(id);
      
      const response: ApiResponse<ResourceResponse> = {
        success: true,
        data: resourceResponse
      };
      
      res.json(response);
    })
  );

  // UPDATE - PUT /api/resources/:id
  router.put('/resources/:id', 
    validateIdParam(),
    validateUpdateNotEmpty(),
    validateDto(UpdateResourceDto, 'body'),
    asyncHandler(async (req: Request, res: Response) => {
      const id = parseInt(req.params.id);
      const updateData = req.body as UpdateResourceDto;

      logger.info('Updating resource', { id, updateData });

      const resourceResponse = await resourceService.updateResource(id, updateData);
      
      const response: ApiResponse<ResourceResponse> = {
        success: true,
        data: resourceResponse,
        message: 'Resource updated successfully'
      };
      
      res.json(response);
    })
  );

  // DELETE - DELETE /api/resources/:id
  router.delete('/resources/:id', 
    validateIdParam(),
    asyncHandler(async (req: Request, res: Response) => {
      const id = parseInt(req.params.id);
      
      logger.info('Deleting resource', { id });

      await resourceService.deleteResource(id);
      
      const response: ApiResponse<null> = {
        success: true,
        message: 'Resource deleted successfully'
      };
      
      res.json(response);
    })
  );

  return router;
};

export default createResourceRoutes;
