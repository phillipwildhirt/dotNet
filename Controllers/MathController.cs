using Microsoft.AspNetCore.Mvc;

namespace dotNet.Controllers;

[ApiController]
[Route("[controller]")]
public class MathController : ControllerBase
{   
    [HttpGet("pi")]
    public ActionResult<string> GetPi(
        [FromQuery, System.ComponentModel.DataAnnotations.Range(0, 15)] int decimals = 2)
    {
        return Math.PI.ToString($"F{decimals}", System.Globalization.CultureInfo.InvariantCulture);
    }
}
